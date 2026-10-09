# Next.js + Upstash Redis 實戰開發與操作指南 (Playbook)

> **Last updated**：2026-09-20

本指南是為需要在 **Next.js (App Router / Serverless)** 環境中整合 **Upstash Redis** 與 **Ratelimit** 的開發者所打造的標準操作手冊（SOP）。未來在新專案中使用此技術棧時，可直接依循此流程在 15 分鐘內完成架設與落地。

## 1. 為什麼選擇 Upstash Redis？(Serverless HTTP vs 傳統 TCP)

### 傳統 TCP Redis (ioredis / node-redis) 在 Serverless 的致命盲點
在傳統 VM 或 Docker 容器中，Node.js 只要維護一個固定連線數的連線池（Connection Pool）。
但在 **Vercel / AWS Lambda** 架構下：
1. 每個 Serverless 容器都是短暫啟動、獨立運行的。
2. 當有 200 個併發請求進來時，平台會瞬間啟動 200 個 Function 實例。
3. 每個實例若都向傳統 Redis 建立 TCP 連線，瞬間就會達到 Redis 的最大連線數上限 (`Max Connections Error`)，導致整站服務癱瘓。

### Upstash 的革命性解法：Stateless HTTP REST
Upstash 專為 Serverless 與 Edge Runtime 設計：
- **基於 HTTP REST API**：每次執行 `redis.set()` 或 `redis.get()`，底層都只是一次乾淨輕巧的單次 HTTP 請求。
- **無狀態 (Stateless)**：不需要維護長連線，連線池由 Upstash 伺服器端託管，完全不怕連線數爆炸。
- **Edge 相容**：傳統 Node.js 的 `net` / `tls` 模組在 Vercel Edge Runtime 無法使用，而 `@upstash/redis` 使用原生 `fetch`，天然可在 Edge 端點高速運行。
- **慷慨的免費額度 (Free Tier)**：每月 500,000 次指令請求（日均約 16,666 次）、256 MB 儲存空間與 10 GB 頻寬（詳細規格與 Pipeline 計費邊界見 [`docs/spec/sync/upstash-redis.md`](../spec/sync/upstash-redis.md)）。

## 2. 外部準備：Upstash 後台建立資料庫與取得金鑰

請依照以下 3 個步驟在 Upstash 官方後台取得連線憑證：

1. **註冊並登入**：
   前往 [Upstash 官方網站](https://upstash.com) 註冊帳號（支援 GitHub 一鍵登入）。
2. **建立 Redis 資料庫**：
   - 點擊 **Create Database**。
   - **Name**：輸入專案名稱（例如 `calo-lite-db`）。
   - **Type**：選擇 **Regional**（免費版）。
   - **Region**：選擇距離您目標使用者或 Vercel 最近的區域（台灣/東亞建議選擇 `ap-northeast-1` Tokyo）。
   - 點擊 **Create**。
3. **複製 REST API 憑證**：
   - 進入資料庫詳細頁面，向下滾動至 **REST API** 區塊。
   - 點擊 **.env** 標籤頁，複製以下兩行設定：
     - `UPSTASH_REDIS_REST_URL`
     - `UPSTASH_REDIS_REST_TOKEN`

## 3. 安裝依賴套件

在 Next.js 專案根目錄執行以下指令：

```bash
# 1. 核心 Redis 用戶端 (基於 HTTP fetch)
npm install @upstash/redis

# 2. 滑動窗口限流器 (防止惡意刷請求打爆免費額度必備)
npm install @upstash/ratelimit

# 3. 選用：高效字串壓縮工具 (將 JSON 壓縮 85%，極致節省儲存空間與頻寬)
npm install lz-string
npm install -D @types/lz-string
```

## 4. 環境變數設定 (`.env.local`)

將步驟 2 取得的金鑰貼入專案根目錄的 `.env.local`：

```ini
# Upstash Redis 連線憑證
UPSTASH_REDIS_REST_URL="https://xxxx-xxxxx.upstash.io"
UPSTASH_REDIS_REST_TOKEN="AXxxxxxxx..."
```

> ⚠️ **安全警告**：請確保 `.env.local` 已包含在 `.gitignore` 中，嚴禁將 Token 提交至公開 GitHub 倉庫！

## 5. Next.js 專案程式碼落地指南（要建立什麼檔案）

建議採用 **DAL (Data Access Layer)** 架構，將 Redis 操作完全封裝在伺服器端：

### 檔案一：建立連線單例與限流器 (`lib/dal/sync.ts` 或 `lib/redis.ts`)

```typescript
import "server-only"; // 防止此檔案被意外打包至前端 Client Bundle
import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

// 1. 初始化 Redis 連線實例
export const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      })
    : Redis.fromEnv(); // 自動 fallback 讀取標準環境變數

// 2. 初始化滑動窗口限流器：限制每個 Identifier 每 1 分鐘最多 30 次請求
export const ratelimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(30, "1 m"),
  prefix: "ratelimit:sync",
  analytics: false, // 關閉分析統計以節省額外的 Redis 指令呼叫
});

// 3. 定義常數與過期時間 (TTL)
const KEY_PREFIX = "sync:snapshot:v2:";
const SNAPSHOT_TTL_SECONDS = 60 * 60 * 24 * 365; // 365 天 (1 年) 滾動過期
```

### 檔案二：封裝常用 CRUD 業務函式

在同一檔案或 DAL 模組中提供標準操作方法：

```typescript
/**
 * 檢查限流狀態
 */
export async function checkRateLimit(userId: string) {
  return await ratelimit.limit(userId);
}

/**
 * 寫入資料 (Create / Update) - 支援 1 年滾動過期
 */
export async function saveUserData<T>(userId: string, data: T) {
  const key = `${KEY_PREFIX}${userId}`;
  // 設定 ex 參數：只要使用者有記錄，過期時間就重新歸零延長 365 天
  await redis.set(key, data, { ex: SNAPSHOT_TTL_SECONDS });
  return { success: true };
}

/**
 * 讀取資料 (Read)
 */
export async function getUserData<T>(userId: string): Promise<T | null> {
  const key = `${KEY_PREFIX}${userId}`;
  return await redis.get<T>(key);
}

/**
 * 刪除資料 (Delete)
 */
export async function deleteUserData(userId: string): Promise<boolean> {
  const key = `${KEY_PREFIX}${userId}`;
  const deletedCount = await redis.del(key);
  return deletedCount > 0;
}
```

### 檔案三：在 Route Handler 中串接呼叫 (`app/api/sync/route.ts`)

在 Next.js App Router 的後端端點使用：

```typescript
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { checkRateLimit, saveUserData, getUserData, deleteUserData } from "@/lib/dal/sync";

// GET: 讀取雲端資料
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const data = await getUserData(session.user.id);
  return NextResponse.json({ data });
}

// POST: 上傳更新資料 (含限流防禦)
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  // 1. 執行限流檢查
  const rate = await checkRateLimit(session.user.id);
  if (!rate.success) {
    return NextResponse.json(
      { error: "RATE_LIMITED", message: "操作過於頻繁，請稍候再試" },
      { status: 429, headers: { "Retry-After": Math.ceil((rate.reset - Date.now()) / 1000).toString() } }
    );
  }

  // 2. 寫入 Redis
  const body = await req.json();
  await saveUserData(session.user.id, body);
  return NextResponse.json({ success: true });
}

// DELETE: 清除雲端資料
export async function DELETE() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  await deleteUserData(session.user.id);
  return NextResponse.json({ success: true, message: "資料已抹除" });
}
```

## 6. 進階實戰技巧：LZ-String 壓縮儲存範例

當需要儲存包含數百筆歷史明細的大型陣列時，**直接存 JSON 會快速吃滿 Upstash 256MB 免費容量**。
搭配 `lz-string` 的實作範例：

```typescript
import LZString from "lz-string";

// 寫入前壓縮：體積縮減 85% 以上
const rawJson = JSON.stringify(largeHistoryArray);
const compressedPayload = LZString.compressToUTF16(rawJson);
await redis.set(key, { payload: compressedPayload, updatedAt: Date.now() }, { ex: 365 * 24 * 3600 });

// 讀取後解壓縮
const record = await redis.get<{ payload: string }>(key);
if (record?.payload) {
  const decompressedJson = LZString.decompressFromUTF16(record.payload);
  const data = JSON.parse(decompressedJson);
}
```

## 7. 長期營運必知的架構防線與注意事項

1. **365 天 (1 年) TTL 滾動過期防禦**：
   - 每次執行帶有 `ex` 的 `SET` 指令，過期時間都會重置為滿血 365 天。
   - 使用者只要一年內有記帳一次，資料永遠都在；徹底棄用超過一年則自動由 Redis 回收，實現零維護成本的空間管理。
2. **前端 2 秒防抖 (Debounce)**：
   - 使用者連續打字或記錄時，**絕不在每次點擊立即打 API**。
   - 等待手停 2 秒後才打包發送 1 次 POST，**有效減少 90% 不必要的請求消耗**，守護每日 10,000 次免費額度。
3. **單次 Payload 體積上限攔截 (5MB)**：
   - 在 API 路由檢查 `compressedPayload.length > 5 * 1024 * 1024`，超過直接回傳 `413 Payload Too Large`，防止惡意攻擊將記憶體撐爆。
4. **線上監控指標**：
   - 定期前往 Upstash Console 觀察 **Daily Requests**（距 10,000 次的水位比例）與 **Data Size**（距 256MB 的比例）。
