# Upstash Redis 技術規格與官方架構摘要 (Upstash Redis Reference Spec)

> **所屬模組**：跨裝置雲端同步 (Cross-Device Cloud Sync)  
> **建立日期**：2026-09-20  
> **技術棧**：Next.js 16 (App Router / Serverless) / `@upstash/redis` / `@upstash/ratelimit`  
> **關聯文件**：[`index.md`](index.md)（跨裝置同步規格書）、[`oauth.md`](oauth.md)（OAuth 身份認證規格書）、[`../../plans/future/REGISTRATION_QUOTA_PLAN.md`](../../plans/future/REGISTRATION_QUOTA_PLAN.md)（註冊名額與後台計畫）

---

## 1. 核心架構與連線模型 (Connection Architecture)

### 1.1 為什麼在 Serverless / Edge 必須使用 Connectionless HTTP REST？
在傳統 VM 或長期運行的 Node.js 服務中，通常使用 TCP 連線池（如 `ioredis`、`node-redis`）。但在 **Next.js App Router (Vercel / Serverless / Edge)** 環境下：
1. **連線池耗竭危機 (Connection Exhaustion)**：
   - 突發高併發時，雲端平台會瞬間啟動數百個無狀態的獨立 Function 容器。
   - 每個實例若都嘗試與 Redis 建立長連線，瞬間就會突破 Redis 伺服器的 `maxclients` 上限，引發整站服務崩潰。
2. **Upstash HTTP/REST 方案**：
   - **完全無狀態 (Stateless)**：每次執行 `redis.set()` 或 `redis.get()`，底層皆使用標準的 HTTP POST Request，連線池由 Upstash 伺服器端託管。
   - **Edge Runtime 相容**：純基於標準 `fetch` API，完全不依賴 Node.js 原生 `net` 或 `tls` 模組，天然支援 Vercel Edge Runtime 與 Cloudflare Workers。

### 1.2 連線實例化標準規範 (SDK Initialization)
依據官方 App Router 最佳實踐，Redis 用戶端應維持**伺服器端單例模式**：

```typescript
import "server-only";
import { Redis } from "@upstash/redis";

// 優先使用自訂環境變數，fallback 自動讀取 UPSTASH_REDIS_REST_URL 與 UPSTASH_REDIS_REST_TOKEN
export const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      })
    : Redis.fromEnv();
```

---

## 2. 官方最新計費模型與資源邊界 (Pricing & Limits)

### 2.1 免費方案 (Free Tier) 最新規格

| 資源指標 | 免費方案配額 (Free Tier) | 說明與架構防禦對策 |
| :--- | :--- | :--- |
| **每月指令上限** | **500,000 commands / 月** | 換算日均約 **16,666 次**。若單日有異常極端突發請求，仍可能觸發保護機制。 |
| **資料儲存上限** | **256 MB** | 搭配 LZ-String 壓縮，以每人平均 120 KB 計算，可無壓容納 2,000 人以上。 |
| **每月頻寬上限** | **10 GB / 月** | 僅計出入流量，日常快照文字同步綽綽有餘。 |
| **最大請求大小** | **10 MB / request** | 單次 POST body 上限；超量會回傳 `ERR max request size exceeded`。 |
| **單筆記錄上限** | **100 MB / record** | 單一 Key 所能存放的最大 Value 體積。 |
| **最大指令併發** | **10,000 commands / 秒** | 瞬時吞吐量極高，無須擔心一般併發打穿。 |
| **免費資料庫數** | **1 個** | 每個帳號享有 1 個永久免費資料庫。 |

### 2.2 計費方案比較 (Free vs. PAYG vs. Fixed)
- **Pay-As-You-Go (PAYG)**：
  - **費用**：$0.20 / 100K commands、儲存 $0.25 / GB（首 1 GB 免費）、頻寬前 200 GB 免費。
  - **預算守衛 (Monthly Budget)**：可於後台設定每月花費上限（如 $5）。**一旦達到預算上限，資料庫將自動進入 Rate-Limit 狀態，徹底杜絕驚喜帳單**。
- **Fixed Plan**：
  - 固定月費制（$10/月 起跳），指令次數完全無限制，適合高頻背景輪詢（如 Sidekiq / BullMQ 等 worker）。

---

## 3. 【重大注意事項】關鍵計費與效能機制

### 3.1 Pipeline 與 Transactions (`/multi-exec`) 的計費真相
> 官方文件原文：
> *"Prefer pipelines and MULTI/EXEC to reduce round trips; **note that each command inside a pipeline or transaction is still billed individually.**"*

* **優勢**：在 Serverless 架構中，50 次獨立 Redis 呼叫會產生 50 次 HTTP 握手（延遲高達 $50 \times 40\text{ms} = 2,000\text{ms}$）。使用 `redis.pipeline()` 僅產生 **1 次 HTTP Request**，延遲降至約 60ms。
* **計費規則**：Upstash 會遍歷 Pipeline 內的每個命令，**逐筆計費**！
  - 若一次 Pipeline 包含 50 次 `HGETALL`，計費系統扣抵 **50 次 Commands**。
* **工程最佳實踐**：
  1. 避免在無分頁的後台一次性拉取數百位用戶的資料。
  2. 搭配 Next.js Server Component 快取（如 `revalidate = 30` 或 `unstable_cache`），防止連續刷新重複計費。

### 3.2 Lua Script (`EVAL`) 的高價值計費紅利
* **計費規則**：在 Upstash Redis 中，執行單次 `redis.eval(...)` 呼叫**僅計為 1 次 Command**！
* **工程價值**：
  - 若在應用層進行「檢查老用戶 (SISMEMBER) + 檢查總人數 (SCARD) + 登記新用戶 (SADD)」，需要 3 次來回與 3 次計費。
  - 將其封裝為單一 Lua 腳本，不僅保證**單執行緒絕對原子性**（杜絕人數突破名額的競態漏洞），更將計費壓低為 **1 次 Command**。

---

## 4. 安全權限與特殊 Token 設定

Upstash 提供多層級安全金鑰：

```mermaid
graph LR
    subgraph Tokens ["Upstash 安全金鑰體系"]
        Standard["Standard Token<br/>(完整讀寫權限)"]
        ReadOnly["Read-Only Token<br/>(僅允許讀取指令)"]
        ACL["ACL REST Token<br/>(細粒度角色權限)"]
    end

    Standard -->|"只存放於 .env.local<br/>嚴禁暴露於 Client"| Backend["Next.js Server API / DAL"]
    ReadOnly -->|"公開查詢 / Edge 快取"| Capacity["/api/auth/capacity (容量預警)"]
    ACL -->|"特定微服務或報表"| Custom["專用 Worker"]
```

1. **Standard Token**：
   - 擁有資料庫全部執行權限。
   - 必須嚴格存放在伺服器端環境變數（`.env.local`），**絕不可在前端 Client Component 讀取或暴露**。
2. **Read-Only Token**：
   - 控制台可直接複製，僅允許讀取類指令（如 `GET`、`SCARD`、`HGETALL`），寫入指令全數拒絕。
   - 適用情境：前端或邊緣節點直接探測系統狀態（如名額容量檢查）。
3. **ACL REST Token**：
   - 可透過 `ACL SETUSER` 搭配 `ACL RESTTOKEN <user> <pass>` 產生指定權限的 REST Token。

---

## 5. 官方限流生態 `@upstash/ratelimit` 實作手冊

### 5.1 限流演算法選擇

| 演算法 (Limiter) | 運作機制 | 適用場景 |
| :--- | :--- | :--- |
| **Sliding Window (滑動窗口)** | 平滑統計時間區間，最精準防禦突發流量，無邊界抖動問題。 | **API 同步、重要表單送出（CaloLite 採用）** |
| **Token Bucket (權杖桶)** | 允許一定程度的突發流量，並以恆定速率補充 Token。 | 下載檔案、偶發批次請求 |
| **Fixed Window (固定窗口)** | 最簡單的時間區間計數，但在窗口切換邊界可能承受雙倍流量。 | 粗粒度防護 |

### 5.2 CaloLite 生產環境設定範式 (`lib/dal/sync.ts`)
```typescript
import { Ratelimit } from "@upstash/ratelimit";
import { redis } from "@/lib/redis"; // 引用單例

export const syncRatelimit = new Ratelimit({
  redis,
  // 單一識別碼 (userId / IP) 每 1 分鐘最多 30 次請求
  limiter: Ratelimit.slidingWindow(30, "1 m"),
  prefix: "ratelimit:sync",
  // 關鍵節能：關閉額外統計分析，避免每次限流額外消耗 Redis 寫入指令
  analytics: false,
});
```

---

## 6. 指令相容性與禁忌指令 (Command Compatibility)

Upstash REST API 支援絕大多數 Redis 命令，但在 Serverless/REST 環境有以下限制：

| 類別 | 支援狀態 | 注意事項 / 禁用指令 |
| :--- | :---: | :--- |
| **String / Hash / Set / ZSet** | ✅ 完整支援 | 支援 `GET`, `SET`, `HGETALL`, `HSET`, `SADD`, `ZADD`, `ZREVRANGE` 等核心操作。 |
| **Scripting (Lua)** | ✅ 完整支援 | 支援 `EVAL`, `EVALSHA`。 |
| **Blocking Commands** | ❌ **不支援** | **禁止使用阻塞式指令**，例如 `BLPOP`, `BRPOP`, `BZPOPMIN`, `BZPOPMAX`（HTTP 連線無法維持連線掛起）。 |
| **Transactions** | ⚠️ 部分支援 | 支援 `/multi-exec` 批次提交，但不支援互動式 `WATCH` / `UNWATCH` / `DISCARD`。 |
| **Pub/Sub & Monitor** | ⚠️ 特殊支援 | 透過 Server-Sent Events (SSE) 實現。 |

---

## 7. 常見錯誤代碼與應對策略 (Troubleshooting)

1. **`ReplyError: ERR max daily request limit exceeded`**：
   - **原因**：當日請求超過免費方案保護限制。
   - **解法**：確認前端是否有未清理的 `setInterval` 輪詢，或綁定 `@upstash/ratelimit` 防止惡意刷量；若屬業務常態成長，升級至 PAYG 方案。
2. **`ERR max request size exceeded`**：
   - **原因**：單次 HTTP Request Body 超過 10 MB。
   - **解法**：CaloLite 全量快照採用 `lz-string` 進行 UTF-16 壓縮，快照體積縮減 85%（通常 < 150 KB），永不超標。
3. **`WRONGPASS invalid password`**：
   - **原因**：Token 錯誤、重置密碼後未同步更新 `.env.local`。
