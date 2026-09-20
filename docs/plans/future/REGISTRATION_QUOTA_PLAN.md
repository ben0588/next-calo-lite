# 雲端同步註冊名額限制、/admin 管理後台與漸進式擴容規劃書
# (Registration Quota, Admin Console & Tiered Capacity Plan)

> **狀態**：📋 待開發規劃 (Planned / Future) — 方案 A（二階段漸進式落地）  
> **建立日期**：2026-09-20  
> **最後修訂**：2026-09-20（依 Upstash 官方最新 500K/月 規格、Pipeline 計費機制、@upstash/ratelimit 既有限流網整合、後台 Server 快取與分頁優化修訂）  
> **適用專案**：CaloLite (Next.js 16 App Router / React 19 / Auth.js v5 / Upstash Redis)  
> **關聯文件**：[`docs/spec/sync/index.md`](../../spec/sync/index.md)（跨裝置同步規格書）、[`docs/spec/sync/upstash-redis.md`](../../spec/sync/upstash-redis.md)（Upstash 技術規格手冊）、[`docs/ROADMAP.md`](../../ROADMAP.md)

---

## 1. 產品背景與核心訴求

### 1.1 背景動機 (Why)
CaloLite 的架構核心是 **Local-First（本機優先）**：
- **一般訪客**：不需要登入，所有卡路里、食物、身體指標紀錄 100% 保存在本機 IndexedDB，零伺服器與資料庫成本。
- **雲端同步用戶**：透過 Google 或 LINE 第三方登入，將資料壓縮同步至 Upstash Redis。

依據 Upstash Redis 官方最新技術與計費規格，免費方案（Free Tier）具備明確的資源邊界：
- **每月指令上限**：**500,000 commands/month**（日均約 **16,666 次**；單日仍有防突發過載保護 `ERR max daily request limit exceeded`）。
- **儲存空間上限**：**256 MB**。
- **每月頻寬上限**：**10 GB**。
- **單次限制與併發**：Max Request 10 MB、Max Record 100 MB、Max Commands/sec 10,000。

#### 雙層安全防禦架構（現況與本計畫定位）
若無名額管制與管理工具，將面臨兩大風險：**配額失控** 與 **營運黑盒子（盲開飛機）**。系統為此建立縱深防禦：
1. **第一層防護（已實作上線 ✅）**：
   - 專案在 [`lib/dal/sync.ts`](file:///c:/Users/user/Desktop/開發程式/next-calo-lite/lib/dal/sync.ts) 已原生整合官方 `@upstash/ratelimit` 滑動窗口限流器（限制單一使用者每 1 分鐘最多 30 次同步操作）。
   - **成效**：徹底阻斷單一用戶在前端狂點、開多分頁同步或惡意腳本瞬時高頻刷爆資料庫配額的風險。
2. **第二層防護（本計畫核心 📋）**：
   - 鎖定「長期總名額上限（Phase 1: 50 人 / Phase 2: 300 人）」。
   - **成效**：防止總註冊人數無序膨脹所引發的儲存體積（256 MB）與常態指令（500K/月）長期失控，並搭配 `/admin` 提供完整營運能見度。

### 1.2 核心策略：方案 A 二階段漸進式（Tiered Rollout）
1. **首波封閉內測（Phase 1: 50 人）**：
   - 設定 `MAX_SYNC_USERS=50`。
   - 搭配純事件驅動節能架構，50 位用戶每日請求預估僅 500 ~ 1,000 次（僅佔日均配額 **3% ~ 6%**），提供高達 **94% 的絕對安全緩衝**。
2. **上線 `/admin` 營運控制台**：
   - 以開發者本人的 Google OAuth `sub` 作為唯一不可偽造之白名單訪問指標。
   - 即時監控配額佔用率、活躍用戶排名與快照體積。
3. **無痛擴容至 300 人（Phase 2: 300 人）**：
   - 經由後台觀測指標穩定、驗證無異常刷量後，僅需在環境變數將 `MAX_SYNC_USERS` 改為 `300`，**零改碼、一秒平穩放寬**（佔日均配額約 **8% ~ 10%**）。

---

## 2. 系統架構與資料模型升級 (Data & Redis Architecture)

### 2.1 致命缺陷分析：為何純 Set 無法支撐後台？
若僅以 Set 儲存 ID：
```plaintext
sync:registered_users -> Set["google_108234...", "line_U123..."]
```
- **缺點**：Set 內部僅有一串冷冰冰的 ID，無姓名、加入時間、最後同步時間與資料大小。
- **嚴重代價**：管理員每次打開後台若要顯示這 50~300 人的資訊，必須遍歷發起數百次 `GET` 請求，刷新一次後台就可能燒掉數百次 Redis 免費額度。

### 2.2 大師級 Redis 建模：Set + ZSet + Hash 三維架構

```mermaid
graph TD
    subgraph QuotaGate ["1. 名額仲裁與判斷 (O(1))"]
        A["sync:registered_users<br/>(Set: 儲存所有已授權 userId)"]
    end

    subgraph ActiveRanking ["2. 活躍度即時排序 (O(log N + M))"]
        B["sync:users:last_active<br/>(ZSet: Score = lastSyncAt, Member = userId)"]
    end

    subgraph UserProfile ["3. 會員資訊中繼資料 (O(1))"]
        C["sync:user_meta:{userId}<br/>(Hash: name, email, provider, joinedAt, lastSyncAt, dataSize)"]
    end

    QuotaGate -.->|"快速成員比對"| ActiveRanking
    ActiveRanking -.->|"分頁 Pipeline 批次拉取"| UserProfile
```

| 資料鍵名 (Key) | 資料型別 | 關鍵欄位 / Score | 職責與效能優勢 |
| :--- | :--- | :--- | :--- |
| **`sync:registered_users`** | `Set<string>` | Member: `userId` | **名額閘門**：供 Lua Script 進行 $O(1)$ 毫秒級判定老用戶與名額計數。 |
| **`sync:users:last_active`** | `Sorted Set (ZSet)` | Score: `lastSyncAt`<br/>Member: `userId` | **活躍索引**：利用 `ZREVRANGEBYSCORE` 秒級取得最新活躍用戶；可即時撈出超過 30 天未活躍名單。 |
| **`sync:user_meta:${userId}`** | `Hash` | `name`, `email`, `provider`, `joinedAt`, `lastSyncAt`, `dataSize` | **會員明細**：儲存個人同步元數據。後台以分頁配合 `redis.pipeline()` 批次抓取。 |

### 2.3 【官方計費重大認知校正】Pipeline 機制與後台節能防禦
> [!IMPORTANT]
> **Upstash 官方計費核心要點**：
> 官方文件明確規範：*“note that each command inside a pipeline or transaction is still billed individually.”*  
> 意即：Pipeline 雖然只消耗 **1 次 HTTP Request**（大幅消除 Serverless 環境中 50 次連線握手所產生的 RTT 網路延遲），但在 Upstash 系統中其所包裝的每個 Command 依然**個別計費**！拉取 50 位會員明細依舊會計為 50 次指令扣抵。

為了防止管理員頻繁存取或重新整理 `/admin` 造成額度無謂消耗，系統實施兩大節能設計：
1. **後台分頁機制 (Pagination)**：
   - 預設每頁僅載入 15 筆明細（`pageSize = 15`），單次頁面查詢僅發送 1 次 `SCARD` + 1 次 `ZREVRANGE` + 15 次 `HGETALL`，將單次載入指令嚴格壓在 **17 次** 內。
2. **Next.js Server 快取保護 (Server-side Cache)**：
   - 後台頁面或查詢函式配置 30 秒至 60 秒的快取（`revalidate = 30` 或 `unstable_cache`）。
   - 管理員連續按下 F5 重新整理時，直接由 Next.js Server 快取回傳，**零 Redis 指令消耗**。

---

## 3. 認證前線與 Redis Lua Script 絕對原子性防護

### 3.1 致命競態盲點剖析
若在應用層將檢查與寫入拆為兩次獨立請求（`SCARD` + `SADD`），在人數接近上限（如 49 人）時，若 5 人同時授權回調，將全數通過判定並寫入，導致人數突破上限變成 54 人。

### 3.2 解決方案：Redis Lua Script 原子化判定
透過單一 Lua 腳本在 Redis 單執行緒環境下一次性完成：
```lua
-- CLAIM_SLOT_LUA
local setKey = KEYS[1]
local userId = ARGV[1]
local maxUsers = tonumber(ARGV[2])

-- 1. 既有老用戶：秒放行 (SISMEMBER)
if redis.call('SISMEMBER', setKey, userId) == 1 then
  return 1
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
> 在 Upstash Redis 中，執行單次 `redis.eval(...)` 腳本**僅計為 1 次 Command**！
> `CLAIM_SLOT_LUA` 將 `SISMEMBER`、`SCARD`、`SADD` 封裝於 Lua 中，不僅達成毫秒級絕對防競態，更將原本應用層需要 3 次 roundtrip 的操作濃縮為 **1 次計費指令**。

### 3.3 前置 UX 友善預警（絕不在授權完才被擋）
1. 提供輕量邊緣 API：`GET /api/auth/capacity`，配置 `s-maxage=60, stale-while-revalidate=30` 快取。
2. 登入 Modal 開啟時預先探測容量。若 `isFull === true`：
   - 按鈕即刻變更為：「⚠️ 雲端同步已額滿（僅供既有用戶登入）」。
   - 下方醒目提示：「**即使不登入，本機所有飲食紀錄與身體指標依然 100% 正常使用且安全留存！**」。

---

## 4. 全鏈路業務時序圖 (End-to-End Sequence Flow)

```mermaid
sequenceDiagram
    autonumber
    actor Admin as 管理者
    actor User as 一般訪客
    participant Modal as 登入彈窗 (LoginModal)
    participant EdgeAPI as 輕量狀態 API (/api/auth/capacity)
    participant Auth as NextAuth (auth.ts)
    participant OAuth as Google / LINE OAuth
    participant DAL as Sync DAL (lib/dal/sync.ts)
    participant Redis as Upstash Redis
    participant AdminPage as 管理後台 (/admin)

    rect rgb(240, 255, 245)
    Note over User, EdgeAPI: 【第 1 階段：前置 UX 預警 (Pre-Check)】
    User->>Modal: 點擊「☁️ 登入同步」
    Modal->>EdgeAPI: GET /api/auth/capacity (Edge Cache 60s)
    EdgeAPI-->>Modal: { isFull: false, maxUsers: 50, currentCount: 12 }
    Modal-->>User: 顯示正常登入按鈕 (附帶「限量封測中」徽章)
    end

    rect rgb(240, 245, 255)
    Note over User, Redis: 【第 2 階段：OAuth 握手與 Lua 原子佔位 (1 command)】
    User->>Auth: 點擊 Google 登入
    Auth->>OAuth: 跳轉 Google 授權頁
    User->>OAuth: 同意授權
    OAuth->>Auth: 授權成功回傳 Code / Token
    Auth->>DAL: checkAndClaimSyncSlot(userId, userProfile)
    DAL->>Redis: EVAL CLAIM_SLOT_LUA (原子性檢查並登記，計 1 次 Command)
    Redis-->>DAL: 回傳 2 (新用戶佔位成功)
    DAL->>Redis: HSET sync:user_meta & ZADD sync:users:last_active
    DAL-->>Auth: allowed: true
    Auth-->>User: 簽發 Session JWT，順利進入系統
    end

    rect rgb(255, 248, 240)
    Note over Admin, AdminPage: 【第 3 階段：/admin 後台安全監控與 Server 快取分頁】
    Admin->>AdminPage: 訪問 /admin?page=1
    AdminPage->>Auth: auth() 取得當前 Session
    alt 非管理員 (currentSub !== process.env.ADMIN_GOOGLE_SUB)
        AdminPage-->>Admin: 靜默 redirect("/") 或 notFound() 隱蔽路徑
    else 管理員本人通行 (命中 30 秒 Server Cache 則直接回傳)
        AdminPage->>Redis: SCARD sync:registered_users (1 cmd)
        AdminPage->>Redis: ZREVRANGE sync:users:last_active 0 14 (1 cmd)
        AdminPage->>Redis: Pipeline 批次載入 15 筆 HGETALL (15 cmds)
        Redis-->>AdminPage: 回傳總量、分頁活躍明細 (共僅 17 cmds)
        AdminPage-->>Admin: 呈現 Cal.com SaaS 風格營運儀表板
    end
    end
```

---

## 5. 具體分層實作設計 (Implementation Details by Layer)

### 5.1 環境變數擴充 (`.env.local`)
```bash
# 雲端同步名額限制 (首波封測預設 50 人，後續擴容至 300 人)
MAX_SYNC_USERS=50

# 管理者 Google 帳號專屬唯一 sub (例如 "google_108234857291039485721")
ADMIN_GOOGLE_SUB="google_YOUR_ACTUAL_GOOGLE_SUB_HERE"
```

### 5.2 資料存取層 (`lib/dal/sync.ts`)
```typescript
import "server-only";
import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

// 連線單例初始化 (優先讀取自訂環境變數，fallback 至 Redis.fromEnv())
const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      })
    : Redis.fromEnv();

// 滑動窗口限流器 (既有防禦：限制單一使用者每 1 分鐘最多 30 次同步操作)
export const ratelimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(30, "1 m"),
  prefix: "ratelimit:sync",
  analytics: false,
});

const REGISTERED_USERS_SET_KEY = "sync:registered_users";
const USERS_LAST_ACTIVE_ZSET_KEY = "sync:users:last_active";
const USER_META_HASH_PREFIX = "sync:user_meta:";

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

export interface UserSyncMeta {
  userId: string;
  name: string;
  email?: string;
  provider: string;
  joinedAt: number;
  lastSyncAt: number;
  dataSize?: number;
}

/**
 * 透過 Lua 腳本原子性檢查並登記名額 (僅消耗 1 次 Redis Command)
 */
export async function checkAndClaimSyncSlot(
  userId: string,
  userProfile?: { name?: string | null; email?: string | null; provider?: string }
): Promise<{ allowed: boolean; reason: "EXISTING_USER" | "SLOT_ACQUIRED" | "CAPACITY_FULL" | "SYSTEM_ERROR" }> {
  const maxUsers = parseInt(process.env.MAX_SYNC_USERS || "50", 10);
  try {
    const status = (await redis.eval(
      CLAIM_SLOT_LUA,
      [REGISTERED_USERS_SET_KEY],
      [userId, maxUsers]
    )) as number;

    const now = Date.now();

    if (status === 1) {
      // 既有用戶：更新活躍時間戳
      await redis.zadd(USERS_LAST_ACTIVE_ZSET_KEY, { score: now, member: userId });
      return { allowed: true, reason: "EXISTING_USER" };
    }

    if (status === 2) {
      // 新用戶：寫入活躍索引與詳細中繼資料
      const pipeline = redis.pipeline();
      pipeline.zadd(USERS_LAST_ACTIVE_ZSET_KEY, { score: now, member: userId });
      pipeline.hset(`${USER_META_HASH_PREFIX}${userId}`, {
        userId,
        name: userProfile?.name || "匿名用戶",
        email: userProfile?.email || "",
        provider: userProfile?.provider || "unknown",
        joinedAt: now,
        lastSyncAt: now,
        dataSize: 0,
      });
      await pipeline.exec();
      return { allowed: true, reason: "SLOT_ACQUIRED" };
    }

    return { allowed: false, reason: "CAPACITY_FULL" };
  } catch (error) {
    console.error("[DAL] checkAndClaimSyncSlot Error:", error);
    return { allowed: false, reason: "SYSTEM_ERROR" };
  }
}

/**
 * 同步成功後更新使用者最後活躍中繼資料
 */
export async function touchUserSyncActivity(userId: string, dataSize: number): Promise<void> {
  const now = Date.now();
  try {
    const pipeline = redis.pipeline();
    pipeline.zadd(USERS_LAST_ACTIVE_ZSET_KEY, { score: now, member: userId });
    pipeline.hset(`${USER_META_HASH_PREFIX}${userId}`, {
      lastSyncAt: now,
      dataSize,
    });
    await pipeline.exec();
  } catch (err) {
    console.error("[DAL] touchUserSyncActivity Error:", err);
  }
}

/**
 * 徹底釋放使用者名額（自願刪除雲端資料時調用）
 */
export async function releaseSyncSlot(userId: string): Promise<void> {
  try {
    const pipeline = redis.pipeline();
    pipeline.srem(REGISTERED_USERS_SET_KEY, userId);
    pipeline.zrem(USERS_LAST_ACTIVE_ZSET_KEY, userId);
    pipeline.del(`${USER_META_HASH_PREFIX}${userId}`);
    await pipeline.exec();
  } catch (error) {
    console.error("[DAL] releaseSyncSlot Error:", error);
  }
}

/**
 * 營運後台專用：分頁批次獲取總量指標與活躍用戶明細 (嚴格控制 Command 數量)
 */
export async function getAdminDashboardData(page: number = 1, pageSize: number = 15) {
  const maxUsers = parseInt(process.env.MAX_SYNC_USERS || "50", 10);
  const totalRegistered = await redis.scard(REGISTERED_USERS_SET_KEY);
  
  const startIndex = (page - 1) * pageSize;
  const endIndex = startIndex + pageSize - 1;
  const activeUserIds = await redis.zrevrange(USERS_LAST_ACTIVE_ZSET_KEY, startIndex, endIndex);

  let userList: UserSyncMeta[] = [];
  if (activeUserIds.length > 0) {
    const pipeline = redis.pipeline();
    activeUserIds.forEach((id) => {
      pipeline.hgetall(`${USER_META_HASH_PREFIX}${id}`);
    });
    const results = await pipeline.exec();
    userList = results.filter((r): r is UserSyncMeta => r !== null && typeof r === "object");
  }

  return {
    totalRegistered,
    maxUsers,
    quotaUsageRate: ((totalRegistered / maxUsers) * 100).toFixed(1),
    remainingSlots: Math.max(0, maxUsers - totalRegistered),
    userList,
    page,
    pageSize,
    totalPages: Math.ceil(totalRegistered / pageSize) || 1,
  };
}
```

### 5.3 認證閘門 (`auth.ts`)
```typescript
callbacks: {
  async signIn({ user, account }) {
    if (!account?.provider || !account?.providerAccountId) {
      return false;
    }

    const userId = `${account.provider}_${account.providerAccountId}`;
    const result = await checkAndClaimSyncSlot(userId, {
      name: user?.name,
      email: user?.email,
      provider: account.provider,
    });

    if (result.allowed) {
      return true;
    }

    return `/auth-error?reason=${result.reason}`;
  },
  // ...維持既有 jwt 與 session 邏輯
}
```

### 5.4 後台頁面架構 (`app/admin/page.tsx` Server Component + 30 秒快取)
```typescript
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { getAdminDashboardData } from "@/lib/dal/sync";
import Link from "next/link";

// 啟用 30 秒 Server-side Cache，避免頻繁重新整理重複消耗 Redis 配額
export const revalidate = 30;

interface AdminPageProps {
  searchParams: Promise<{ page?: string }>;
}

export default async function AdminDashboardPage({ searchParams }: AdminPageProps) {
  const session = await auth();
  const adminSub = process.env.ADMIN_GOOGLE_SUB;
  const currentSub = session?.user?.id;

  // 1. Google sub 唯一白名單嚴格安全守衛
  if (!session || !currentSub || !adminSub || currentSub !== adminSub) {
    redirect("/"); // 非本人靜默踢回首頁，隱蔽後台存在
  }

  const resolvedParams = await searchParams;
  const page = Math.max(1, parseInt(resolvedParams.page || "1", 10));

  // 2. 獲取儀表板分頁聚合數據 (僅消耗 ~17 指令)
  const data = await getAdminDashboardData(page, 15);

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between border-b pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight">CaloLite 營運控制台</h1>
          <p className="text-xs text-muted-foreground mt-0.5">跨裝置雲端同步配額與會員即時監控</p>
        </div>
        <div className="text-xs font-mono bg-muted/80 px-3 py-1.5 rounded-full border">
          名額：{data.totalRegistered} / {data.maxUsers} ({data.quotaUsageRate}%)
        </div>
      </div>

      {/* 總覽指標卡 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-card border p-4 rounded-xl shadow-2xs">
          <p className="text-xs text-muted-foreground font-medium">已登記同步名額</p>
          <p className="text-2xl font-bold mt-1 tracking-tight">{data.totalRegistered}</p>
        </div>
        <div className="bg-card border p-4 rounded-xl shadow-2xs">
          <p className="text-xs text-muted-foreground font-medium">剩餘可用名額</p>
          <p className="text-2xl font-bold mt-1 tracking-tight text-emerald-600 dark:text-emerald-400">
            {data.remainingSlots}
          </p>
        </div>
        <div className="bg-card border p-4 rounded-xl shadow-2xs">
          <p className="text-xs text-muted-foreground font-medium">配額使用率</p>
          <p className="text-2xl font-bold mt-1 tracking-tight">{data.quotaUsageRate}%</p>
        </div>
      </div>

      {/* 會員清單表格 (分頁) */}
      <div className="bg-card border rounded-xl overflow-hidden shadow-2xs">
        <div className="p-4 border-b bg-muted/20 flex items-center justify-between">
          <h2 className="text-sm font-semibold">
            活躍使用者列表 (第 {data.page} 頁 / 共 {data.totalPages} 頁)
          </h2>
          <span className="text-xs text-muted-foreground">以最後同步時間倒序排列</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/50 border-b text-muted-foreground">
              <tr>
                <th className="p-3 font-medium">使用者</th>
                <th className="p-3 font-medium">驗證來源</th>
                <th className="p-3 font-medium">註冊加入時間</th>
                <th className="p-3 font-medium">最後同步活躍時間</th>
                <th className="p-3 font-medium text-right">快照體積</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.userList.map((u) => (
                <tr key={u.userId} className="hover:bg-muted/30 transition-colors">
                  <td className="p-3">
                    <p className="font-medium text-foreground">{u.name || "未命名用戶"}</p>
                    <p className="font-mono text-[10px] text-muted-foreground">{u.userId}</p>
                  </td>
                  <td className="p-3 font-mono uppercase text-[11px]">{u.provider}</td>
                  <td className="p-3 text-muted-foreground">
                    {new Date(Number(u.joinedAt)).toLocaleDateString()}
                  </td>
                  <td className="p-3 font-mono text-muted-foreground">
                    {u.lastSyncAt ? new Date(Number(u.lastSyncAt)).toLocaleString() : "尚未同步"}
                  </td>
                  <td className="p-3 text-right font-mono text-muted-foreground">
                    {u.dataSize ? `${(u.dataSize / 1024).toFixed(1)} KB` : "-"}
                  </td>
                </tr>
              ))}
              {data.userList.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-muted-foreground">
                    尚無同步用戶資料
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 分頁導航列 */}
        {data.totalPages > 1 && (
          <div className="p-3 border-t bg-muted/10 flex items-center justify-between text-xs">
            <Link
              href={`/admin?page=${Math.max(1, data.page - 1)}`}
              className={`px-3 py-1.5 rounded-md border ${
                data.page <= 1 ? "pointer-events-none opacity-40" : "hover:bg-muted"
              }`}
            >
              上一頁
            </Link>
            <span className="text-muted-foreground font-mono">
              {data.page} / {data.totalPages}
            </span>
            <Link
              href={`/admin?page=${Math.min(data.totalPages, data.page + 1)}`}
              className={`px-3 py-1.5 rounded-md border ${
                data.page >= data.totalPages ? "pointer-events-none opacity-40" : "hover:bg-muted"
              }`}
            >
              下一頁
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
```

---

## 6. 配額壓力與成本對照試算 (Phase 1 vs. Phase 2)

> 基準：Upstash Free Tier 每月 **500,000 次指令**（日均約 **16,666 次**），儲存空間 **256 MB**。

| 評估維度 | Phase 1 (首波封測 50 人) | Phase 2 (後續擴容 300 人) | 系統安全防禦機制 |
| :--- | :--- | :--- | :--- |
| **儲存容量佔用** | 約 $6 \text{ MB}$ (佔比 **2.3%**) | 約 $36 \text{ MB}$ (佔比 **14%**) | 遠低於 Upstash 256 MB 免費容量上限。 |
| **日常指令消耗 (DAU 30%)** | 約 **225 次 / 日** (佔比 **1.3%**) | 約 **1,350 次 / 日** (佔比 **8.1%**) | 絕大部分額度處於充裕狀態。 |
| **極端高壓全活指令** | 約 **1,500 次 / 日** (佔比 **9.0%**) | 約 **9,000 次 / 日** (佔比 **54.0%**) | 第一層 `@upstash/ratelimit` 擋住異常刷量，第二層總量閘門壓住基準線。 |
| **後台查詢消耗** | 單次 **17 指令** (分頁 15 筆) | 單次 **17 指令** (分頁 15 筆) | 30 秒 Server 快取確保重複整理不重算。 |
| **營運能見度** | **100% 透明** (/admin 即時看板) | **100% 透明** (/admin 即時看板) | 隨時掌握幽靈人口並可手動清理釋放名額。 |
| **財務風險** | **0 元（永久免費）** | **0 元（永久免費）** | 雙重防禦確保專案永不產生突發帳單。 |

---

## 7. 驗收標準 (Definition of Done - DoD)

1. [ ] **Google sub 白名單安全守衛**：非指定 `ADMIN_GOOGLE_SUB` 之訪客或未登入者，訪問 `/admin` 時 100% 靜默重定向回首頁，隱蔽後台存在。
2. [ ] **Lua Script 原子性並發驗證**：在第 50 名名額邊界下進行並發請求測試，註冊總人數嚴格鎖死在 50 人，零穿透漏洞，單次判定消耗 1 次 Command。
3. [ ] **第一層防刷保護驗證**：驗證既有 `@upstash/ratelimit` 在 1 分鐘內超過 30 次同步時，正確回傳 HTTP 429 限制。
4. [ ] **前置 UX 預警驗證**：名額達標時，前端登入 Modal 按鈕明確標示「已額滿（僅供既有用戶）」，不讓新用戶白費力氣授權。
5. [ ] **Pipeline 批次效能與分頁快取驗證**：打開 `/admin` 儀表板時，以單一 HTTP Request 批次拉取首頁 15 筆明細，並透過 30 秒 Server 快取確保重複刷新不重複扣抵 Redis 指令。
6. [ ] **活躍度排名驗證**：用戶在任一裝置新增或刪除紀錄後，後台會員清單之最後同步時間即時刷新，並依時間戳自動浮動至頂部。
7. [ ] **名額動態釋放驗證**：用戶於選單中點擊「永久刪除雲端資料」，該帳號即刻自 Set、ZSet 與 Hash 中除名，剩餘名額自動 +1。
8. [ ] **無痛平穩擴容驗證**：在 `.env.local` 將 `MAX_SYNC_USERS` 修改為 `300` 後，系統即時放寬門檻，無須重構代碼。
