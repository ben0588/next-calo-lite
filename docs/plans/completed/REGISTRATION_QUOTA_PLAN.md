# 雲端同步註冊名額限制、Zero-UI 與 Discord Webhook 智能運營規劃書
# (Registration Quota, Zero-UI & Discord Webhook Operations Plan)

> **狀態**：✅ **已驗收交付 (Completed)** — Zero-UI 輕量架構（去後台化）  
> **建立日期**：2026-09-20  
> **最後修訂**：2026-10-02（依據 ADR 決策捨棄 `/admin` 前端介面，全面改採 Redis Lua 原子名額卡控 + Discord Webhook 狀態推播 + Redis 異常警報機制）  
> **適用專案**：CaloLite (Next.js 16 App Router / React 19 / Auth.js v5 / Upstash Redis)  
> **關聯文件**：
> - 決策記錄：[`docs/execution-records/decisions/2026-10-02_rejection-of-admin-console-in-favor-of-discord-webhook.md`](../../execution-records/decisions/2026-10-02_rejection-of-admin-console-in-favor-of-discord-webhook.md)
> - 跨裝置同步：[`docs/spec/sync/index.md`](../../spec/sync/index.md)
> - Upstash 規格：[`docs/spec/sync/upstash-redis.md`](../../spec/sync/upstash-redis.md)

---

## 1. 產品背景與核心訴求

### 1.1 背景動機 (Why)
CaloLite 的架構核心是 **Local-First（本機優先）**：
- **一般訪客**：不需要登入，所有卡路里、食物、身體指標紀錄 100% 保存在本機 IndexedDB，零伺服器與資料庫成本。
- **雲端同步用戶**：透過 Google 或 LINE 第三方登入，將資料壓縮同步至 Upstash Redis。

依據 Upstash Redis 官方免費方案（Free Tier）規格：
- **每月指令上限**：**500,000 commands/month**（日均約 **16,666 次**）。
- **儲存空間上限**：**256 MB**。
- **每月頻寬上限**：**10 GB**。

#### 雙層安全防禦架構
1. **第一層防護（已實作上線 ✅）**：
   - 專案在 [`lib/dal/sync.ts`](file:///c:/Users/user/Desktop/開發程式/next-calo-lite/lib/dal/sync.ts) 已原生整合官方 `@upstash/ratelimit` 滑動窗口限流器（限制單一使用者每 1 分鐘最多 30 次同步操作）。
   - **成效**：徹底阻斷單一用戶在前端狂點、開多分頁同步或惡意腳本瞬時高頻刷爆資料庫配額的風險。
2. **第二層防護（本計畫核心 📋）**：
   - 鎖定「長期總名額上限（Phase 1: 50 人 / Phase 2: 300 人）」。
   - **成效**：防止總註冊人數無序膨脹所引發的儲存體積（256 MB）與常態指令（500K/月）長期失控。

---

### 1.2 關鍵架構革新：Zero-UI 運營策略（捨棄 /admin）

依據 [2026-10-02 ADR 決策](../../execution-records/decisions/2026-10-02_rejection-of-admin-console-in-favor-of-discord-webhook.md)，我們決定**完全不自建 `/admin` 前端介面**：
1. **隱私至上**：密碼本就由 OAuth 保障而不可知，管理員亦無須檢視會員真實姓名與 Email 等個人敏感資訊 (PII)。
2. **極致輕量**：省去後台頁面、路由白名單、分頁元件與重複查詢消耗的 Redis 指令。
3. **即時監控由 Discord 承擔**：名額異動、滿額警戒與 Redis 異常透過 **Discord Webhook** 秒級推播至開發者手機頻道。
4. **極限維運依賴 Upstash Data Browser**：若真需手動清除長期幽靈戶，直接開啟 Upstash 官方網頁控制台即可完成，零代碼負擔。

---

## 2. 系統架構與資料模型 (Data & Redis Architecture)

在捨棄後台展示個資的需求後，Redis 資料結構大幅精簡為「雙鍵架構」，免除儲存冗餘 Hash 個資：

```mermaid
graph TD
    subgraph QuotaGate ["1. 名額仲裁與判斷 (O(1))"]
        A["sync:registered_users<br/>(Set: 儲存所有已取得資格之 userId)"]
    end

    subgraph ActiveRanking ["2. 活躍度與幽靈戶索引 (O(log N))"]
        B["sync:users:last_active<br/>(ZSet: Score = lastSyncTimestamp, Member = userId)"]
    end

    QuotaGate -.->|"原子同步寫入"| ActiveRanking
```

| 資料鍵名 (Key) | 資料型別 | 關鍵欄位 / Score | 職責與效益 |
| :--- | :--- | :--- | :--- |
| **`sync:registered_users`** | `Set<string>` | Member: `userId` | **名額閘門**：供 Lua Script 進行 $O(1)$ 毫秒級判定老用戶與名額計數（`SCARD`）。 |
| **`sync:users:last_active`** | `Sorted Set (ZSet)` | Score: `lastSyncAt`<br/>Member: `userId` | **活躍索引**：記錄最後同步時間。可直接在 Upstash Data Browser 依時間排序檢視幽靈用戶。 |

---

## 3. 認證前線與 Redis Lua Script 絕對原子性防護

### 3.1 解決方案：Redis Lua Script 原子化判定
透過單一 Lua 腳本在 Redis 單執行緒環境下一次性完成（計為 **1 次 Command**）：

```lua
-- CLAIM_SLOT_LUA
local setKey = KEYS[1]
local userId = ARGV[1]
local maxUsers = tonumber(ARGV[2])

-- 1. 既有老用戶：秒放行 (SISMEMBER)
if redis.call('SISMEMBER', setKey, userId) == 1 then
  return 1 -- 老用戶登入，不佔新名額
end

-- 2. 檢查當前人數 (SCARD)
local currentCount = redis.call('SCARD', setKey)
if currentCount >= maxUsers then
  return 0 -- 名額已滿，拒絕佔位
end

-- 3. 未滿額：原子性登記佔位 (SADD)
redis.call('SADD', setKey, userId)
return 2 -- 新用戶成功取得名額
```

> [!TIP]
> **Lua Script 計費紅利**：
> 在 Upstash Redis 中，執行單次 `redis.eval(...)` 腳本**僅計為 1 次 Command**！毫秒級防競態同時節省配額。

### 3.2 前置 UX 友善預警
1. 提供輕量邊緣 API：`GET /api/auth/capacity`，配置 `s-maxage=60, stale-while-revalidate=30` 快取。
2. 登入 Modal 開啟時預先探測容量。若 `isFull === true`：
   - 按鈕即刻變更為：「⚠️ 雲端同步已額滿（僅供既有用戶登入）」。
   - 下方醒目提示：「**即使不登入，本機所有飲食紀錄與身體指標依然 100% 正常使用且安全留存！**」。

---

## 4. 全鏈路業務時序圖 (End-to-End Sequence Flow)

```mermaid
sequenceDiagram
    autonumber
    actor User as 一般訪客 / 新用戶
    participant Modal as 登入彈窗 (LoginModal)
    participant EdgeAPI as 輕量狀態 API (/api/auth/capacity)
    participant Auth as NextAuth (auth.ts)
    participant DAL as Sync DAL (lib/dal/quota.ts)
    participant Redis as Upstash Redis
    participant Discord as Discord Webhook

    rect rgb(240, 255, 245)
    Note over User, EdgeAPI: 【第 1 階段：前置 UX 預警 (Pre-Check)】
    User->>Modal: 點擊「☁️ 登入同步」
    Modal->>EdgeAPI: GET /api/auth/capacity (Edge Cache 60s)
    EdgeAPI-->>Modal: { isFull: false, maxUsers: 50, currentCount: 12 }
    Modal-->>User: 顯示正常登入按鈕 (附帶「名額限量中」徽章)
    end

    rect rgb(240, 245, 255)
    Note over User, Discord: 【第 2 階段：OAuth 握手與 Lua 原子佔位 + Webhook 推播】
    User->>Auth: 點擊第三方登入 (Google / LINE)
    Auth->>DAL: checkAndClaimSyncSlot(userId, provider)
    DAL->>Redis: EVAL CLAIM_SLOT_LUA (1 cmd)
    alt 新用戶佔位成功 (回傳 2)
        Redis-->>DAL: 佔位成功 (count = 13)
        DAL->>Redis: ZADD sync:users:last_active (更新活躍時間)
        DAL--)Discord: 非同步觸發 [新用戶加入] Embed 通知 (附帶進度條)
        DAL-->>Auth: allowed: true
    else 名額已滿被拒 (回傳 0)
        Redis-->>DAL: 額滿拒絕
        DAL--)Discord: 非同步觸發 [額滿被拒警報] Embed 通知
        DAL-->>Auth: allowed: false (重定向並顯示友好提示)
    else Redis 異常 / 連線超時 (Fail-Open 降級)
        Redis--xDAL: 連線錯誤或超過每日配額
        DAL--)Discord: 非同步觸發 [REDIS 異常警報] (帶 5 分鐘冷卻保護)
        DAL-->>Auth: 降級處理 (允許或安全提示)
    end
    end
```

---

## 5. 具體分層實作設計 (Implementation Details by Layer)

### 5.1 環境變數擴充 (`.env.local`)
```bash
# 雲端同步名額限制 (首波封測預設 50 人，後續擴容至 300 人)
MAX_SYNC_USERS=50

# 營運與安全監控 Discord Webhook
DISCORD_ALERT_WEBHOOK_URL="https://discord.com/api/webhooks/..."
```

---

### 5.2 Discord Webhook 模組設計 (`lib/discord.ts`)

具備三種通知等級，以及防止連線異常時狂發洗版、被 Discord 限流的 **冷卻節流機制 (Throttling)**：

```typescript
// lib/discord.ts
const WEBHOOK_URL = process.env.DISCORD_ALERT_WEBHOOK_URL;

// 異常通知冷卻記憶體字典（防止通知風暴）
let lastErrorAlertAt = 0;
const ERROR_ALERT_COOLDOWN_MS = 5 * 60 * 1000; // 5 分鐘冷卻

function renderProgressBar(current: number, max: number, length = 10): string {
  const ratio = Math.min(Math.max(current / max, 0), 1);
  const filled = Math.round(ratio * length);
  const empty = length - filled;
  return `${"█".repeat(filled)}${"░".repeat(empty)} ${current}/${max} (${Math.round(ratio * 100)}%)`;
}

/**
 * 1. 成功新增同步用戶通知 (INFO)
 */
export async function notifyNewSyncUser(params: {
  provider: string;
  currentCount: number;
  maxUsers: number;
}) {
  if (!WEBHOOK_URL) return;
  const { provider, currentCount, maxUsers } = params;
  const isNearlyFull = currentCount >= maxUsers * 0.9;

  const embed = {
    title: isNearlyFull ? "⚠️ 雲端同步名額即將額滿！" : "🎉 新用戶成功取得雲端同步名額",
    color: isNearlyFull ? 0xf59e0b : 0x10b981, // Amber or Emerald
    fields: [
      { name: "登入管道", value: provider.toUpperCase(), inline: true },
      { name: "當前名額狀態", value: `\`${renderProgressBar(currentCount, maxUsers)}\``, inline: false },
    ],
    footer: { text: "CaloLite Sync Operations" },
    timestamp: new Date().toISOString(),
  };

  await fetch(WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ embeds: [embed] }),
  }).catch((err) => console.error("[DiscordWebhook] Send failed:", err));
}

/**
 * 2. 用戶因滿額被擋通知 (WARN)
 */
export async function notifyQuotaRejected(params: { provider: string; maxUsers: number }) {
  if (!WEBHOOK_URL) return;
  const embed = {
    title: "🚫 雲端同步名額已滿，新用戶被阻擋",
    color: 0xef4444, // Red
    description: `有訪客嘗試透過 **${params.provider.toUpperCase()}** 登入，但總名額已達上限 (${params.maxUsers} 人)。`,
    fields: [
      { name: "建議行動", value: "若需擴容，請至 `.env.local` 調整 `MAX_SYNC_USERS` 或至 Upstash Console 清除久未活躍用戶。" },
    ],
    timestamp: new Date().toISOString(),
  };

  await fetch(WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ embeds: [embed] }),
  }).catch(() => {});
}

/**
 * 3. Redis 系統連線或配額異常警報 (CRITICAL)
 * 具備 5 分鐘冷卻，嚴防連線中斷引發 Webhook 暴衝與 429 封鎖
 */
export async function notifyRedisError(error: unknown, context: string) {
  if (!WEBHOOK_URL) return;

  const now = Date.now();
  if (now - lastErrorAlertAt < ERROR_ALERT_COOLDOWN_MS) {
    return; // 冷卻中，跳過通知
  }
  lastErrorAlertAt = now;

  const errorMessage = error instanceof Error ? error.message : String(error);
  const embed = {
    title: "🚨 【緊急】Upstash Redis 服務異常！",
    color: 0xdc2626, // Crimson Red
    description: `系統在執行 \`${context}\` 時遭遇錯誤，雲端同步功能可能受阻。`,
    fields: [
      { name: "錯誤訊息", value: `\`\`\`${errorMessage.slice(0, 1000)}\`\`\`` },
      { name: "可能原因", value: "1. Upstash 每日/每月指令額度已耗盡\n2. 網路連線逾時\n3. REST 憑證失效" },
    ],
    footer: { text: "此警報具備 5 分鐘冷卻保護，避免重複轟炸" },
    timestamp: new Date().toISOString(),
  };

  await fetch(WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ embeds: [embed] }),
  }).catch(() => {});
}
```

---

### 5.3 名額管理與佔位邏輯 (`lib/dal/quota.ts`)

```typescript
// lib/dal/quota.ts
import { redis } from "@/lib/upstash";
import { notifyNewSyncUser, notifyQuotaRejected, notifyRedisError } from "@/lib/discord";

const REGISTERED_SET_KEY = "sync:registered_users";
const ACTIVE_ZSET_KEY = "sync:users:last_active";

const CLAIM_SLOT_LUA = `
local setKey = KEYS[1]
local userId = ARGV[1]
local maxUsers = tonumber(ARGV[2])

if redis.call('SISMEMBER', setKey, userId) == 1 then
  return 1
end

local currentCount = redis.call('SCARD', setKey)
if currentCount >= maxUsers then
  return 0
end

redis.call('SADD', setKey, userId)
return 2
`;

export async function checkAndClaimSyncSlot(
  userId: string,
  provider: string
): Promise<{ allowed: boolean; reason?: "QUOTA_FULL" | "SYSTEM_ERROR" }> {
  const maxUsers = Number(process.env.MAX_SYNC_USERS) || 50;

  try {
    const result = (await redis.eval(
      CLAIM_SLOT_LUA,
      [REGISTERED_SET_KEY],
      [userId, maxUsers]
    )) as number;

    if (result === 1) {
      // 既有授權老用戶，更新最後活躍時間
      redis.zadd(ACTIVE_ZSET_KEY, { score: Date.now(), member: userId }).catch(() => {});
      return { allowed: true };
    }

    if (result === 2) {
      // 新用戶取得名額！
      redis.zadd(ACTIVE_ZSET_KEY, { score: Date.now(), member: userId }).catch(() => {});
      
      // 背景非同步推播 Discord (不 await，不拖慢登入)
      redis.scard(REGISTERED_SET_KEY).then((currentCount) => {
        notifyNewSyncUser({ provider, currentCount, maxUsers });
      }).catch(() => {});

      return { allowed: true };
    }

    // result === 0：名額額滿
    notifyQuotaRejected({ provider, maxUsers }).catch(() => {});
    return { allowed: false, reason: "QUOTA_FULL" };

  } catch (error) {
    console.error("[Quota] Redis check failed:", error);
    // 觸發 Redis 異常告警
    notifyRedisError(error, "checkAndClaimSyncSlot").catch(() => {});
    
    // 依業務原則：可選安全拒絕或放行。預設保護資料庫安全，回傳系統錯誤
    return { allowed: false, reason: "SYSTEM_ERROR" };
  }
}
```

---

### 5.4 前端輕量狀態 API (`app/api/auth/capacity/route.ts`)

```typescript
// app/api/auth/capacity/route.ts
import { NextResponse } from "next/server";
import { redis } from "@/lib/upstash";

export const runtime = "edge";

export async function GET() {
  const maxUsers = Number(process.env.MAX_SYNC_USERS) || 50;
  try {
    const currentCount = await redis.scard("sync:registered_users");
    return NextResponse.json(
      {
        isFull: currentCount >= maxUsers,
        currentCount,
        maxUsers,
        remainingSlots: Math.max(0, maxUsers - currentCount),
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=30",
        },
      }
    );
  } catch {
    // 異常時降級回傳寬鬆狀態
    return NextResponse.json({ isFull: false, maxUsers, currentCount: 0 });
  }
}
```

---

## 6. 配額壓力與成本對照試算 (Phase 1 vs. Phase 2)

> 基準：Upstash Free Tier 每月 **500,000 次指令**（日均約 **16,666 次**），儲存空間 **256 MB**。

| 評估維度 | Phase 1 (首波封測 50 人) | Phase 2 (後續擴容 300 人) | 系統安全與省流機制 |
| :--- | :--- | :--- | :--- |
| **儲存容量佔用** | 約 $1 \text{ MB}$ (佔比 **< 0.5%**) | 約 $6 \text{ MB}$ (佔比 **2.3%**) | 移除 Hash 會員個資表，純 Set+ZSet 體積近乎於零。 |
| **日常指令消耗 (DAU 30%)** | 約 **225 次 / 日** (佔比 **1.3%**) | 約 **1,350 次 / 日** (佔比 **8.1%**) | 極致精簡，保留高達 90%+ 安全餘裕。 |
| **極端高壓全活指令** | 約 **1,500 次 / 日** (佔比 **9.0%**) | 約 **9,000 次 / 日** (佔比 **54.0%**) | 第一層 `@upstash/ratelimit` 擋住異常刷量，第二層總量閘門壓住基準線。 |
| **後台巡檢消耗** | **0 指令** (無 /admin 頁面) | **0 指令** (無 /admin 頁面) | 改用 Webhook 事件推播，不再產生後台輪詢負擔。 |
| **運營能見度** | **手機即時推播** (Discord Embed) | **手機即時推播** (Discord Embed) | 隨時掌握進度條；手動清理開啟 Upstash Data Browser。 |
| **財務風險** | **0 元（永久免費）** | **0 元（永久免費）** | 雙重防禦確保專案永不產生突發帳單。 |

---

## 7. 驗收標準 (Definition of Done - DoD)

1. [x] **ADR 決策記錄歸檔**：已於 `docs/execution-records/decisions/` 確立捨棄自建後台、改採 Zero-UI + Discord Webhook 之架構決策。
2. [x] **Lua Script 原子性防競態**：`lib/dal/quota.ts` 透過單一 Lua Script 實現毫秒級 O(1) 佔位卡控，嚴防穿透。
3. [x] **第一層防刷保護整合**：既有 `@upstash/ratelimit` 滑動窗口保護（30次/分）正常防護。
4. [x] **前置 UX 預警與無痛提示**：`LoginDialog` 與 `/api/auth/capacity` 聯動，額滿時提供醒目提醒與本機資料安全保證；`<AuthErrorToast />` 友善捕捉 OAuth 被拒。
5. [x] **Discord 新用戶進度推播**：`lib/discord.ts` 背景非同步推播 Embed 綠色卡片與 ASCII 進度條。
6. [x] **Discord 額滿被拒推播**：滿額攔截時發出紅色告警 Embed 訊息。
7. [x] **Redis 異常通知與 5 分鐘冷卻保護**：連線或配額異常時發送緊急警報，具備 5 分鐘冷卻防暴衝保護。
8. [x] **無痛平穩擴容與名額釋放閉環**：環境變數 `MAX_SYNC_USERS` 即時生效，且使用者刪除雲端快照時自動呼叫 `releaseSyncSlot` 釋出名額。
