# 方案 B：第三方登入 (Google / LINE) 與 Upstash Redis 雲端同步規劃書 (Sync OAuth Implementation Plan)
> **狀態**：規劃中 (Draft - 已補強 Body Metrics 資料模型、選用性質說明與登入同意規範)  
> **建立日期**：2026-09-17  
> **適用專案**：CaloLite (Next.js 16 / React 19 / Tailwind 4)  
> **設計規範遵循**：[`docs/DESIGN.md`](file:///c:/Users/user/Desktop/各式資料保存/個人筆記/功能作品區/next-calo-lite/docs/DESIGN.md) (Cal.com SaaS 設計系統)

---

## 1. 核心理念與架構目標

本規劃書為 CaloLite 落地「方案 B：社交第三方輕量登入 (Google / LINE) + Upstash Redis」跨裝置雲端同步架構：

1. **Local-First 極致響應**：本機 IndexedDB 依然為核心第一儲存源，離線可記帳、操作零延遲。
2. **完全選用 (Opt-in) 設計**：第三方登入為**純選用功能**。若使用者無跨裝置同步需求，完全不必登入，維持純本機離線模式，現有所有功能不受任何影響。
3. **免除密碼與帳號管理負擔**：不自建「信箱＋自訂密碼」系統，不維護密碼雜湊與「忘記密碼」信件鏈路，完全由 Google 與 LINE 處理身分認證（OAuth 2.0 / OIDC）。
4. **無關聯資料庫（Zero-RDBMS）**：不需 PostgreSQL、Prisma 或 Supabase，直接利用 **Upstash Serverless Redis** 以用戶唯一識別碼（UID）為 Key，存放高壓縮 Base64 飲食資料。
5. **不怕快取清除與換機**：即便使用者清除瀏覽器快取或換新手機，只需再次點擊「Google / LINE 登入」，立即無縫拉回雲端最新資料。
6. **多裝置並存不互踢**：電腦端與手機 PWA 各自持有獨立加密 JWT，各自合法同步，不會產生後者登入踢掉前者的問題。
7. **智慧防抖與零延遲**：打字過程零請求；按下紀錄本機 0.01 秒完成；透過「防抖合併」與「離場強制 Flush」機制，兼顧極致省流與資料零遺失。
8. **嚴格保護使用者資料自主權**：提供使用者自主「永久銷毀雲端資料」權限，銷毀時僅刪除 Upstash 雲端 Key 並登出，本機 IndexedDB 紀錄完好保留，平滑退回單機離線模式。
9. **後台極簡觀測**：不浪費資源自建 `/admin` 後台，透過 Google Search Console、Vercel Web Analytics 與 Upstash Console 達成全面監控。

---

## 2. 外部服務與金鑰準備清單 (Credentials Checklist)

本架構涉及 3 個外部平台，所有服務均可使用永久免費額度（Free Tier）：

| 服務項目 | 用途 | 必備環境變數 / 金鑰名稱 | 取得管道與設定指引 |
| :--- | :--- | :--- | :--- |
| **Upstash Redis** | 雲端同步資料庫與 API 限流計數 | `UPSTASH_REDIS_REST_URL`<br/>`UPSTASH_REDIS_REST_TOKEN` | 1. 註冊並登入 [Upstash Console](https://console.upstash.com/)。<br/>2. 建立 Database（建議區域選擇 **AWS `ap-northeast-1` (Tokyo)**，與 Vercel 東京節點同區）。<br/>3. 在資料庫主頁複製 **REST API** 的 URL 與 Token。 |
| **Google Cloud Console** | Google 第三方登入 | `AUTH_GOOGLE_ID`<br/>`AUTH_GOOGLE_SECRET` | 1. 前往 [Google Cloud Console](https://console.cloud.google.com/) 建立新專案。<br/>2. 設定「OAuth 同意畫面」（User Type 選外部，填入應用程式名稱與信箱）。<br/>3. 建立憑證 $\rightarrow$「OAuth 用戶端 ID」$\rightarrow$ 應用程式類型選「網頁應用程式」。<br/>4. 設定**已授權的重新導向 URI**：<br/>• 本地端：`http://localhost:3000/api/auth/callback/google`<br/>• 線上端：`https://你的網域.vercel.app/api/auth/callback/google` |
| **LINE Developers** | LINE 第三方登入 | `AUTH_LINE_ID`<br/>`AUTH_LINE_SECRET` | 1. 前往 [LINE Developers Console](https://developers.line.biz/)。<br/>2. 建立 Provider，並建立一個 **LINE Login** Channel。<br/>3. 在「LINE Login」分頁填入 **Callback URL**：<br/>• 本地端：`http://localhost:3000/api/auth/callback/line`<br/>• 線上端：`https://你的網域.vercel.app/api/auth/callback/line`<br/>4. 在「Basic settings」複製 Channel ID 與 Channel Secret。 |
| **Auth.js (NextAuth)** | 伺服器 JWT 加密簽名密鑰 | `AUTH_SECRET` | 開發者在終端機執行指令產出一組高強度 32 位元隨機字串：<br/>`npx auth secret` 或 `openssl rand -base64 33` |

---

## 3. 環境變數範本 (`.env.local`)

```env
# ==========================================
# 1. Auth.js (NextAuth v5) 核心設定
# ==========================================
AUTH_SECRET="your_generated_high_entropy_secret_here"
# 本地開發時可自動偵測，部署至 Vercel 請確保填入正確正式網址
NEXTAUTH_URL="http://localhost:3000"

# ==========================================
# 2. 第三方 OAuth 憑證
# ==========================================
# Google Cloud Console
AUTH_GOOGLE_ID="xxxxxxxxxxxx-xxxxxxxxxxxxxxxx.apps.googleusercontent.com"
AUTH_GOOGLE_SECRET="GOCSPX-xxxxxxxxxxxxxxxxxxxx"

# LINE Developers Console
AUTH_LINE_ID="1234567890"
AUTH_LINE_SECRET="abcdef1234567890abcdef1234567890"

# ==========================================
# 3. Upstash Redis (Tokyo ap-northeast-1)
# ==========================================
UPSTASH_REDIS_REST_URL="https://your-db-name.upstash.io"
UPSTASH_REDIS_REST_TOKEN="AXXXAAInc..."

# ==========================================
# 4. 系統通知 (選用)
# ==========================================
# 若發生 Redis 異常或嚴重衝突時推播告警
DISCORD_ALERT_WEBHOOK_URL=""
```

---

## 4. 認證機制與 Session 生命週期架構 (Auth & Session Lifecycle)

### 4.1 為什麼不需要 OAuth Access Token Refresh 機制？
* 本專案**不是**代表使用者存取 Google Drive 檔案或 LINE 聊天室，系統**不需要任何第三方平台 API 存取權限**。
* Google / LINE OAuth 的唯一作用是「**身分證明**」：在授權當下，由官方證明該使用者擁有不可竄改之專屬 UID（Google 為 `sub`，LINE 為 `userId`）。
* 驗證通過後，Next.js 伺服器簽發由 `AUTH_SECRET` 加密的 **專屬 HttpOnly JWT Cookie** 給瀏覽器。
* 後續每次與 Upstash Redis 通訊，皆只驗證我們自己簽發的 JWT，與 Google / LINE 官方伺服器再無任何網路牽扯，因此完全不需要維護 OAuth Refresh Token。

### 4.2 滾動更新（Rolling Session）與長效登入體驗
為符合個人記帳應用「開箱即記、免反覆登入」的工具特質，設定長效過期策略：
* `maxAge: 365 * 24 * 60 * 60`（Session 預設有效期 1 年）。
* `updateAge: 24 * 60 * 60`（每 24 小時使用者只要開啟一次 App，伺服器背景自動順延 1 年）。
* **效果**：只要使用者有在正常使用，**幾乎達到「永久保留登入狀態」的絕佳手感**。

### 4.3 多裝置並存無狀態原則（電腦 Web + 手機 PWA）
* 由於採用無狀態（Stateless）JWT 架構，Token 存放於各自設備的 Cookie 中。
* 電腦登入 Google 後，放著不管；外出以手機 PWA 登入同一 Google 帳號，兩台裝置各自持有有效 JWT。
* **兩端皆合法，伺服器不記錄「排他性 Session」，絕不發生「新裝置登入踢掉舊裝置」的尷尬情況**。

### 4.4 為什麼捨棄「自訂 Email + 密碼」註冊？
1. **零密碼資安負擔**：免除雜湊演算法（Argon2/Bcrypt）與密碼防護，資料庫內無任何密碼，即使遭駭亦無密碼外流風險。
2. **免除郵件發送服務成本**：傳統帳號必須實作「忘記密碼信」與「信箱驗證」，需額外介接 SendGrid/Resend，增加維護負擔與垃圾郵件退信問題。
3. **轉換率最高**：現代使用者抗拒繁瑣表單，一鍵社交登入流暢度最佳。

---

## 5. 零資料庫架構與 Redis 資料模型設計 (Zero-RDBMS Schema)

### 5.1 鍵值命名規範 (Key Design)

系統使用 OAuth 回傳的永久不可變唯一識別碼，組合成專屬 Redis Key：

```text
calo:sync:user:{provider}_{uid}
```
*範例：`calo:sync:user:google_1145141919810` 或 `calo:sync:user:line_U1a2b3c4d5e`*

### 5.2 雲端頂層 Wrapper 與 Payload 結構 (CloudSyncRecord & CloudSyncPayload)

以 Redis `String` 序列化儲存；`dataPayload` 為整個 `CloudSyncPayload` 物件壓縮後的 Base64 字串：

```typescript
/** Redis 頂層 Wrapper：版本控制與識別用途 */
export interface CloudSyncRecord {
  version: number;         // 整數版本號（樂觀鎖，防止並發寫入覆蓋）
  payloadVersion: 2;       // 對應本機備份格式版本（v2 = 含 body metrics）
  updatedAt: number;       // UTC 毫秒時間戳記
  dataPayload: string;     // lz-string.compressToBase64(JSON.stringify(CloudSyncPayload))
  email?: string;          // 僅供識別/除錯用
  provider: "google" | "line";
}

/** 壓縮前的完整同步資料 Payload（對應本機備份 v2 格式）*/
export interface CloudSyncPayload {
  dietEntries: SyncDietEntry[];        // 全量飲食記錄（含軟刪除記錄）
  bodyMetrics: SyncBodyMetricEntry[];  // 全量體態記錄（體重 / 腰圍，每日至多 1 筆）
  userProfile?: {                      // TDEE 試算參數（可選）
    gender?: "male" | "female";
    age?: number;
    height?: number;
    weight?: number;
    activityLevel?: number;
  };
  metricSettings?: {                   // 身體指標模組開關設定（可選）
    weightEnabled: boolean;
    waistEnabled: boolean;
    targetWeight?: number;
  };
  dailyTarget?: number;                // 每日熱量目標 (kcal)
}
```

### 5.3 飲食資料項目 (SyncDietEntry) 與軟刪除機制

飲食記錄在壓縮寫入前，每個項目皆包含變更追蹤欄位：

```typescript
export interface SyncDietEntry {
  id: string;             // 唯一識別碼 (UUID 或 時間戳字串)
  name: string;
  calories: number;
  protein?: number;
  date: string;           // YYYY-MM-DD
  createdAt: string;      // ISO 字串
  updatedAt: number;      // 變更毫秒時間戳 (Last-Write-Wins 依據)
  deletedAt?: number;     // 軟刪除時間戳 (存在即代表已刪除，防止合併時被舊端復活)
}
```

* **軟刪除判定**：使用者在介面刪除項目時，標記 `deletedAt = Date.now()` 而不立即物理清除。
* **合併仲裁 (LWW)**：以 `Math.max(updatedAt, deletedAt || 0)` 為準，最新狀態若是已刪除，雙端皆認同刪除。
* **物理垃圾回收 (GC)**：本地排程將超過 30 天的 `deletedAt` 資料徹底剔除。

### 5.4 身體指標資料項目 (SyncBodyMetricEntry) 與 LWW 機制

> **第三階段已實作**：本機 `BodyMetricEntry` 已完整支援體重 (kg) 與腰圍 (cm) 追蹤，每日至多 1 筆，以 `metric_YYYY-MM-DD` 為主鍵。同步版本統一使用 `date` 作為唯一主鍵：

```typescript
export interface SyncBodyMetricEntry {
  date: string;         // YYYY-MM-DD，亦為唯一主鍵（每日至多 1 筆）
  weight?: number;      // 體重 (kg)，保留一位小數
  waist?: number;       // 腰圍 (cm)，保留一位小數
  updatedAt: number;    // LWW 仲裁時間戳（覆蓋判定）
  deletedAt?: number;   // 軟刪除時間戳（手動清除當日記錄時標記）
}
```

* **每日唯一性保證**：同一 `date` 的後寫記錄（`updatedAt` 較大）覆蓋前寫記錄（LWW）。
* **欄位選填容忍**：`weight` 與 `waist` 均可選填；僅記錄體重時 `waist` 為 `undefined`，反之亦然。
* **垃圾回收規則**：超過 90 天的 `deletedAt` 記錄由本地端物理清除。

---

## 6. 同步觸發時機與「防抖 (Debounce)」精確定義

| 使用者操作階段 | 本機行為 (IndexedDB / State) | 網路與雲端行為 (Upstash Redis) | 設計意圖 |
| :--- | :--- | :--- | :--- |
| **1. 打字輸入中 (Typing)** | 僅變更 React 表單 `formData` 局部 State。 | **完全零網路請求**。 | 絕對不在打字時偷傳，不浪費任何頻寬與效能。 |
| **2. 明確操作點 (Mutation)**<br/>• 按下「記錄」<br/>• 按下「刪除」<br/>• 點擊「快捷標籤」<br/>• 儲存目標熱量/個人體態 | **0.01 秒瞬間寫入** 本機 IndexedDB，介面進度條與熱量立即更新完成。 | **啟動 2 秒防抖倒數 (Debounce Timer)**。<br/>若 2 秒內有連續操作，計時器重置。 | 保證手感極致絲滑，無需等待伺服器轉圈。 |
| **3. 防抖結束或離場 Flush** | 無需變更。 | 1. 手停 2 秒：打包壓縮發送 1 次 POST。<br/>2. **離場 Flush**：若使用者按下記錄後立刻切到其他 App 或回桌面，監聽 `visibilitychange: hidden` **立即強制發送未送出資料**。 | 避免吃完一餐連續記 3 筆發送 3 次 API，同時確保離開 App 時絕不漏單。 |
| **4. 電腦端分頁喚醒 (Wakeup)** | 比對雲端版本與本地版本，若雲端較新，自動執行 ID 聯集與 LWW 合併。 | 監聽 `visibilitychange: visible` 或 `focus`，發送極輕量 GET Check 檢查版本。 | 晚上打開電腦螢幕，中午在手機記錄的項目無感自動呈現，**無需手動 F5 重新整理**。 |

---

## 7. Header 介面呈現與帳號控制規範 (Header UI & Account Management)

嚴格遵守 [`docs/DESIGN.md`](file:///c:/Users/user/Desktop/各式資料保存/個人筆記/功能作品區/next-calo-lite/docs/DESIGN.md) 之 Cal.com 現代簡約 SaaS 設計語言：

### 7.1 Header 右側區域佈局

目前 Header 右側為 36x36px 圓形齒輪按鈕。整合第三方登入後，右側維持乾淨的雙按鈕排列（齒輪 + 帳號）：

1. **未登入狀態 (Logged Out)**：
   * 呈現符合 Cal.com 規範的 `{component.button-icon-circular}`：
     * 規格：36x36px 正圓 (`rounded.full`)、白底 (`#ffffff`)、1px 細線框 (`#e5e7eb`)，內嵌墨色訪客圖標 (`<User className="w-4 h-4 stroke-[1.8]" />`)。
     * 點擊：彈出輕量登入對話框（提供「以 Google 登入」與「以 LINE 登入」兩顆 `{component.button-primary}` 風格按鈕）。
2. **已登入狀態 (Logged In)**：
   * 呈現 36px 正圓社交大頭貼（`{component.avatar-circle}`）：
     * 直接顯示 Google / LINE 取得的頭像圖片；若無圖片則以首字母顯示。
     * 大頭貼右下角附帶直徑 7px 的**同步狀態小綠燈**（已同步：常綠；同步中：微弱呼吸脈衝；斷線/錯誤：琥珀色）。
     * 點擊：呼出浮凸帳號控制下拉選單（Account Popover）。

### 7.2 帳號控制下拉選單 (Account Popover) 內容規範

選單卡片樣式：白底 (`#ffffff`)、`rounded.lg` (12px 圓角)、`shadow-lg` 微陰影，內含三個分層：

* **頂層（用戶資訊）**：顯示使用者大頭貼、顯示名稱、綁定 Email 以及第三方標籤（Google / LINE）。
* **中層（同步控制）**：
  * 當前同步狀態文字提示（例如「已於 14:32 完成同步」）。
  * 包含一顆「立即手動同步」按鈕。
* **底層（退場與自主權）**：
  * **「登出帳號」**：清除本機 JWT Session Cookie，停止雲端通訊。本機資料不受影響。
  * **「永久刪除雲端資料 (Delete Cloud Data)」**：
    * **操作防線**：點擊後彈出警示確認對話框（強調本操作不可逆）。
    * **伺服器處置**：發送 `DELETE /api/sync`，徹底清除 Upstash Redis 該用戶的 Key (`calo:sync:user:{provider}_{uid}`)。
    * **本機 Local-First 處置**：**完全保留本機 IndexedDB 的飲食紀錄**，自動強制登出並平滑退回純本機離線模式，跳出成功 Toast：「*雲端備份已永久銷毀，您的本機記帳資料已安全保留*」。

---

## 8. 系統運作時序流程 (Sequence Diagram)

```mermaid
sequenceDiagram
    autonumber
    actor User as 使用者
    participant Browser as 瀏覽器 / PWA (IndexedDB)
    participant NextAuth as Next.js Auth 端點 (/api/auth)
    participant OAuth as Google / LINE 伺服器
    participant SyncAPI as 同步 API (/api/sync)
    participant Redis as Upstash Redis

    rect rgb(227, 242, 253)
    Note over User,OAuth: 階段一：一鍵社交登入 (取得專屬 UID)
    User->>Browser: 點擊「以 Google 登入」或「以 LINE 登入」
    Browser->>NextAuth: 發起 OAuth 流程
    NextAuth->>OAuth: 轉導至授權頁面
    User->>OAuth: 同意授權
    OAuth-->>NextAuth: 回傳 Auth Code 並交換 Token
    NextAuth-->>Browser: 發布加密 JWT Session Cookie (1 年長效滾動)
    Browser->>Browser: Header 切換為 36px 圓形大頭貼
    end

    rect rgb(255, 249, 196)
    Note over Browser,Redis: 階段二：初次登入或換機拉取 (Pull)
    Browser->>SyncAPI: 登入成功後觸發拉取最新資料 (攜帶 Cookie)
    SyncAPI->>SyncAPI: 驗證 JWT Session 取得 provider_uid
    SyncAPI->>Redis: 讀取 calo:sync:user:{uid}
    alt 雲端有舊資料
        Redis-->>SyncAPI: 回傳 Base64 Payload + Version
        SyncAPI-->>Browser: 回傳雲端資料
        Browser->>Browser: 執行 ID 聯集 + LWW 自動雙向合併並寫入 IndexedDB
    else 雲端為新用戶
        Redis-->>SyncAPI: nil
        SyncAPI-->>Browser: 回傳無雲端資料，觸發初次完整上傳 (Push)
    end
    end

    rect rgb(232, 245, 233)
    Note over Browser,Redis: 階段三：日常記帳、防抖合併與 Flush (Push)
    User->>Browser: 連續新增 2 筆飲食紀錄 (午餐 + 飲料)
    Browser->>Browser: 0.01 秒連續寫入本機 IndexedDB (UI 零延遲更新)
    Note over Browser: 防抖倒數 2 秒 (連續操作重置計時器)
    alt 使用者手停 2 秒
        Browser--)SyncAPI: 打包壓縮成單一 Payload，POST 推送 (帶 clientVersion)
    else 使用者立即切出 App (回桌面/關螢幕)
        Browser--)SyncAPI: visibilitychange 觸發即時 Flush，立即送出 Payload
    end
    SyncAPI->>Redis: 比對 Version 進行樂觀鎖寫入 (Version + 1)
    Redis-->>SyncAPI: 寫入成功
    SyncAPI-->>Browser: 回傳 200 OK (更新本地 clientVersion)
    end

    rect rgb(255, 235, 238)
    Note over User,Redis: 階段四：永久刪除雲端資料 (Data Ownership)
    User->>Browser: 於大頭貼選單點擊「永久刪除雲端資料」並二次確認
    Browser->>SyncAPI: 發送 DELETE /api/sync
    SyncAPI->>Redis: 徹底銷毀 calo:sync:user:{uid} Key
    SyncAPI-->>Browser: 回傳 200 刪除成功
    Browser->>Browser: 清除 JWT Cookie，保留本機 IndexedDB，退回離線狀態
    end
```

---

## 9. 預期新增與修改之檔案模組 (File Mapping)

```
next-calo-lite/
├── auth.ts                         # [NEW] NextAuth v5 (Auth.js) 配置設定 (Google & LINE Provider, 365天滾動JWT)
├── middleware.ts                   # [NEW] 路由 Session 檢查與 Cookie 處理
├── app/
│   ├── api/
│   │   ├── auth/
│   │   │   └── [...nextauth]/
│   │   │       └── route.ts        # [NEW] Auth.js 核心路由處理器
│   │   └── sync/
│   │       └── route.ts            # [NEW] 雲端同步端點 (GET 拉取 / POST 推送 / DELETE 銷毀雲端資料)
├── components/
│   ├── layout/
│   │   └── Header.tsx              # [MODIFY] 右側加入 36px 頭像/訪客按鈕與使用者選單聯動
│   ├── auth/
│   │   ├── user-avatar-button.tsx  # [NEW] 36px 圓形頭像/訪客按鈕 (帶同步狀態指示燈)
│   │   ├── user-account-menu.tsx   # [NEW] 帳號控制下拉選單 (用戶資料、手動同步、登出、刪除雲端資料)
│   │   └── login-dialog.tsx        # [NEW] 社交登入對話框 (含 Checkbox 同意條款 → Google / LINE 按鈕)
│   ├── providers/
│   │   └── session-provider.tsx    # [NEW] Auth.js SessionProvider 封裝
│   ├── settings-modal.tsx          # [MODIFY] 補充說明帳號與雲端同步狀態
│   └── sync/
│       └── sync-status-badge.tsx   # [NEW] 狀態指示燈
├── hooks/
│   └── use-cross-device-sync.ts    # [NEW] 跨裝置同步 Hook (登入連動、防抖合併、離場 Flush、喚醒比對、409 合併)
├── lib/
│   ├── dal/
│   │   └── sync.ts                 # [NEW] Upstash Redis 讀寫與刪除 DAL 封裝 (calo:sync:user:{uid})
│   ├── validations/
│   │   └── sync.ts                 # [NEW] Zod Schema 驗證請求體
│   └── utils/
│       ├── sync-merge.ts           # [NEW] ID 聯集與 LWW (Last-Write-Wins) 合併演算法
│       └── compression.ts          # [NEW] lz-string.compressToBase64 / decompressFromBase64 封裝
```

---

## 10. 後台數據觀測策略 (Observability Without Custom Admin)

為追求最精簡代碼量與最低維護負擔，**本方案不自建 `/admin` 專屬路由**，而是透過現成成熟工具全維度涵蓋：

1. **使用者點閱、SEO 與熱門搜尋詞**：
   * **Google Search Console (GSC)**：監控曝光數、點擊率、收錄狀況與搜尋排名。
2. **應用層即時流量與效能**：
   * **Vercel Web Analytics**：開箱即用（已存在於 `package.json`），監看即時造訪人數、地區分佈與裝置佔比。
3. **資料庫與同步健康度監控**：
   * **Upstash Web Console**：
     * **Commands/sec**：觀察每秒指令峰值。
     * **Daily Requests**：觀察距每日 10,000 次免費額度的水位比例。
     * **Data Size**：觀察所有使用者的總壓縮儲存量（256 MB 免費額度）。
4. **異常即時推播 (選用)**：
   * 在 `/api/sync` 端點加入錯誤捕獲（`try-catch`），若發生 Upstash 連線超時或未預期錯誤，非同步推播訊息至個人的 Discord 文字頻道。

---

## 11. 待安裝套件清單

```bash
# 1. 認證核心 (Auth.js for Next.js 16/React 19)
npm install next-auth@beta

# 2. Redis 連線與限流防禦
npm install @upstash/redis @upstash/ratelimit

# 3. 高效字串壓縮工具
npm install lz-string
npm install --save-dev @types/lz-string
```

---

## 12. 推進時程與里程碑 (Milestones)

* **Phase 0：前置作業（文件法規準備）**
  * ✅ 新增 `/policy` 使用者條款頁（說明服務性質、帳號責任、資料說明）。
  * ✅ 更新 `/privacy` 隱私權條款（含 Google / LINE / Upstash / Vercel 第三方說明）。
  * ✅ 補強本規劃書資料模型（含 `SyncBodyMetricEntry` 與 `CloudSyncPayload`）。
* **Phase 1：外部憑證就緒 (User Action)**
  * 註冊 Upstash Redis 並取得 REST 憑證（建議區域：Tokyo `ap-northeast-1`）。
  * 於 Google Cloud Console 與 LINE Developers 建立 OAuth Client，取得 Client ID / Secret。
  * 在 Google Cloud Console OAuth 同意畫面填入 `/policy` 與 `/privacy` 的公開 URL。
* **Phase 2：後端驗證與 API 實作**
  * 配置 `auth.ts` 與 `/api/auth/[...nextauth]`。
  * 實作 `/api/sync`（支援 GET 增量比對、POST 樂觀鎖版本控制、DELETE 雲端銷毀）。
  * 封裝 Upstash Redis DAL 與 Rate Limiting。
* **Phase 3：前端同步演算法與 Hook 串接**
  * 實作 `lz-string` Base64 編解碼與 LWW 合併模組（涵蓋 `dietEntries` + `bodyMetrics` + 設定）。
  * 實作 `useCrossDeviceSync` Hook，綁定登入狀態、防抖合併、離場 Flush 與 `visibilitychange`。
* **Phase 4：UI 介面整合與驗證**
  * 實作 `login-dialog.tsx`，確保同意 Checkbox 未勾選時登入按鈕完全禁用。
  * 在 `Header` 整合 36px 正圓大頭貼/訪客鈕與帳號下拉選單（含永久刪除雲端資料）。
  * 驗證「手機記帳 $\rightarrow$ 桌機分頁喚醒 $\rightarrow$ 無感自動合併（含體重/腰圍）」完整閉環。
  * 驗證「刪除雲端資料 $\rightarrow$ 雲端 Key 清空 $\rightarrow$ 本機 IndexedDB 紀錄安然無恙」的 Local-First 特性。
