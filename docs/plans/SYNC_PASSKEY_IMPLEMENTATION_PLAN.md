# 方案 A：個人同步金鑰實作規劃書 (Sync Passkey Implementation Plan)
> **Last updated**：2026-09-11

本規劃書旨在為 CaloLite 落地「方案 A：個人同步金鑰 (Sync Passkey)」跨裝置雙向同步功能。兼顧 Local-First 極致響應速度、零密碼配對體驗、伺服器防爆限流，以及輕量後台數據觀測。

## 1. 外部服務與金鑰準備清單

本架構選用 Upstash Serverless Redis 作為雲端中繼儲存庫，所有服務均享有永久免費額度（Generous Free Tier）。

| 服務名稱 | 用途 | 取得項目 / 金鑰格式 | 取得方式 |
| :--- | :--- | :--- | :--- |
| **Upstash Redis** | 雲端鍵值資料儲存與限流計算 | `UPSTASH_REDIS_REST_URL`<br/>`UPSTASH_REDIS_REST_TOKEN` | 註冊 [Upstash Console](https://console.upstash.com/)，建立 Database（務必選取 **AWS `ap-northeast-1` (Tokyo, Japan)**，與 Vercel 東京節點同區低延遲），複製 REST 連線資訊。 |
| **自訂 Admin 金鑰** | `/admin` 私有後台保護 | `ADMIN_SECRET_KEY` | 開發者自行產生一組 32 位元高強度隨機字串（如 `openssl rand -hex 16`）。 |
| **Discord Webhook**<br/>（選用，建議） | 伺服器異常與容量即時告警 | `DISCORD_ALERT_WEBHOOK_URL` | 在個人的 Discord 伺服器文字頻道點擊「設定」$\rightarrow$「整合」$\rightarrow$「建立 Webhook」取得推播網址。 |

### Upstash Redis 官方免費方案規格指標 (Free Tier Specs)

依據 Upstash Console 最新官方方案規格（Subscription Free Plan）：

| 指標項目 | 官方免費額度 | CaloLite 實際評估與架構意義 |
| :--- | :--- | :--- |
| **Commands (per second)** | **10,000 / 秒** | 突發處理能力極強，無懼多裝置同時喚醒之瞬間併發。 |
| **Request Size** | **10 MB** | 官方上限 10 MB，CaloLite 嚴格限制 Payload $\le$ 500 KB，僅佔額度的 5%，安全邊界充裕。 |
| **Record Size** | **100 MB** | 單一 Key 最大支援 100 MB，個人數萬筆 Base64 壓縮飲食紀錄（約 50 KB）僅佔 0.05%。 |
| **Data Size (總容量)** | **256 MB** | 足夠容納超過 5,000 組以上的完整多年度飲食漫遊資料。 |
| **Monthly Bandwidth** | **50 GB / 月** | 每月 50 GB 流量。若單次同步 50 KB，相當於每月可支援高達 **1,000,000 次** 雙向同步。 |
| **Price** | **Free (永久免費)** | 完全符合零成本、零維護之個人開源應用訴求。 |

## 2. 套件依賴與編解碼規範

專案需安裝以下 4 個輕量套件：

```bash
npm install @upstash/redis @upstash/ratelimit lz-string qrcode.react
npm install --save-dev @types/lz-string
```

### 套件職責與實作規範
- **`@upstash/redis`**：透過純 HTTP REST 操作 Redis，無連線池維持成本。
  - **安全防線**：PWA 客戶端**絕對嚴禁直連 Upstash**，所有請求一律經過 Next.js API Route，Token 永不外流至瀏覽器。
- **`@upstash/ratelimit`**：基於滑動視窗（Sliding Window）的差異化限流。
- **`lz-string`（關鍵編碼規範）**：
  - **強制採用 `compressToBase64()` / `decompressFromBase64()`**。
  - **嚴禁使用 `compressToUTF16()`**：UTF-16 產生的特殊字元在通過 HTTP POST JSON 序列化、REST 跳脫字元處理時極易損毀。Base64 產出純 ASCII 字元，換取 100% 傳輸相容性與穩定度。
- **`qrcode.react`**：
  - 桌機端指定 `renderAs="svg"` 繪製配對 QR Code，在大螢幕與高 DPI 下縮放不失真，辨識率最高。
- **行動端掃碼解碼**：
  - 優先調用現代瀏覽器原生 `window.BarcodeDetector`（硬體解碼、反應零延遲、0 KB 套件體積負擔）。
  - 不支援時才優雅降級（Fallback）使用輕量相機串流掃描。

## 3. 環境變數設定

### 本地開發環境 (`.env.local`)
```env
# Upstash Redis REST 連線（僅於 Server 端讀取）
UPSTASH_REDIS_REST_URL="https://your-db-name.upstash.io"
UPSTASH_REDIS_REST_TOKEN="AXXXAAInc..."

# 後台存取保護密鑰
ADMIN_SECRET_KEY="calo_admin_secret_super_safe_key"

# 伺服器主動告警 Webhook（選用）
DISCORD_ALERT_WEBHOOK_URL="https://discord.com/api/webhooks/..."
```

### Vercel 線上部署
- 於 Vercel 專案後台 `Settings` $\rightarrow$ `Environment Variables` 填入上述變數。

## 4. 設定彈窗 (SettingsModal) 與同步開關 UX 規範

### 雙軌安全網原則
1. **完整保留 JSON 匯出/匯入**：
   - 同步功能是「背景自動漫遊」，而 JSON 檔案是「離線手動冷備份」與「資料自主權（Data Ownership）」的終極保險。
   - 兩者互不衝突，嚴禁移除或弱化 JSON 備份功能。
2. **開關（Toggle）切換保護邏輯**：
   - **開啟開關**：展開 Passkey 輸入框與「產生新金鑰 / 掃碼 QR Code」面板；初次配對成功後寫入 `localStorage`，立即啟動背景同步監聽。
   - **關閉開關**：
     - **防掉資料優先**：系統於斷開前**自動發起最後一次資料推送**，確保雲端擁有此裝置當下的最新狀態。
     - **乾淨離線**：推送完成後，清除本機儲存的 Passkey，並註銷 `visibilitychange`、`focus` 與前景定時輪詢監聽器，使 App 徹底回到純本機離線模式。

### 雙軌配對機制（相機掃碼 + 6 碼文字）
- **軌道 A（URL Hash 零知識掃碼）**：
  - 桌機產生 QR Code：`https://domain/sync-pair?ticket=TICKET_ID#key=ENCRYPTION_KEY`。
  - `#key`（URL Hash）在瀏覽器發送請求時絕不傳遞給伺服器，手機掃描後由前端直接提取存入 IndexedDB，伺服器零知識。
- **軌道 B（iOS Standalone PWA 友好文字金鑰）**：
  - 解決 iOS 相機掃碼必定跳轉 Safari、無法直接進入獨立主畫面 PWA 的沙盒分裂問題。
  - 介面同時提供 6 碼易讀文字金鑰（如 `CALO-8888`）。
  - 伺服器僅儲存 `SHA-256(Passkey)` 雜湊，客戶端以該金鑰做本機加解密，兼顧安全與 iOS PWA 輸入體驗。

### 同步資料模型規範 (Schema)
飲食記錄項目的型別擴充定義，確保雙向同步合併無衝突：

```typescript
export interface SyncDietEntry {
  id: string;             // 唯一識別碼 (UUID 或毫秒時間戳)
  name: string;
  calories: number;
  protein?: number;
  date: string;           // YYYY-MM-DD
  createdAt: string;      // ISO 字串
  updatedAt: number;      // 毫秒時間戳 (變更判定)
  deletedAt?: number;     // 軟刪除時間戳 (若存在代表已刪除，防止合併時復活)
}

// 雲端儲存 Hash 結構
export interface CloudSyncRecord {
  version: number;        // 整數版本號（樂觀鎖）
  updatedAt: number;      // UTC 毫秒時間戳
  dataPayload: string;    // lz-string.compressToBase64 壓縮字串
}
```

- **軟刪除判定規則**：
  - 使用者點擊刪除：不直接從陣列剔除，而是標記 `deletedAt: Date.now()`。
  - 前端 UI 渲染：過濾條件為 `!entry.deletedAt`。
  - 合併演算法（LWW）：以 `Math.max(updatedAt, deletedAt || 0)` 裁決。若最新狀態為已刪除，雙端一致認可刪除。
  - 垃圾回收（GC）：超過 30 天的已刪除項目才由本機排程徹底清除。

## 5. 系統運作時序流程

```mermaid
sequenceDiagram
    autonumber
    actor User as 使用者<br/>（桌機瀏覽器）
    participant PC as 桌機前端<br/>（IndexedDB）
    participant API as Next.js API<br/>（/api/sync）
    participant Redis as Upstash<br/>（Serverless DB）
    actor Phone as 使用者<br/>（手機 PWA）
    participant Mob as 手機前端<br/>（IndexedDB）

    rect rgb(227, 242, 253)
    Note over User,Redis: 階段一：初次金鑰產生與雙軌配對
    User->>PC: 打開 SettingsModal 啟用「雲端同步開關」
    PC->>API: 請求註冊金鑰（產生 CALO-8888）
    API->>Redis: 初始化鍵值紀錄 (version: 1)
    API-->>PC: 註冊成功，回傳配對參數
    PC->>PC: 顯示 SVG QR Code 與 6 碼文字金鑰
    alt 方式 A：手機相機掃碼
        Phone->>Mob: 掃描 QR Code (經由 URL Hash 提取金鑰)
    else 方式 B：iOS PWA 手動輸入
        Phone->>Mob: 於主畫面 PWA 內手動輸入 CALO-8888
    end
    Mob->>API: 攜帶金鑰拉取完整資料
    API->>Redis: 讀取最新 Payload
    Redis-->>API: 回傳 Base64 壓縮字串
    API-->>Mob: 解壓並回傳
    Mob->>Mob: 寫入手機 IndexedDB，配對完成
    end

    rect rgb(255, 249, 196)
    Note over Phone,Redis: 階段二：日常手機記帳（背景靜默推送）
    Phone->>Mob: 外出新增午餐紀錄
    Mob->>Mob: 瞬間寫入 IndexedDB（零延遲）
    Mob--)API: 防抖延遲 2 秒，POST 推送 Base64 資料 (帶 clientVersion)
    API->>Redis: 更新 Payload，遞增版本號至 version: 2
    end

    rect rgb(232, 245, 233)
    Note over User,Redis: 階段三：桌機回到分頁（事件感知拉取）
    User->>PC: 切回 CaloLite 分頁 (觸發 visibilitychange / focus)
    PC->>API: 檢查版本差異 (帶上本地 clientVersion)
    alt 雲端版本較新
        API->>Redis: 拉取最新 Base64 Payload
        API-->>PC: 回傳最新資料
        PC->>PC: 執行 (ID 聯集 + LWW + deletedAt) 自動合併
    else 版本一致
        API-->>PC: 回傳 304 Not Modified (零頻寬耗損)
    end
    end
```

## 6. 防爆、分級限流與 409 自動融合 (Flowchart)

所有進入 API 端點的請求皆依序通過安全鎖，並支援 409 衝突自動無感融合：

```mermaid
flowchart TD
    Start([用戶端請求抵達]) --> CheckEndpoint{檢查請求端點}

    CheckEndpoint -->|配對端點 /api/sync/pair| LimitPair{限流防禦 1<br/>每分鐘上限 5 次}
    CheckEndpoint -->|同步端點 /api/sync| LimitSync{限流防禦 2<br/>每分鐘上限 60 次}

    LimitPair -->|超過上限| Block429[回傳 429 Too Many Requests]
    LimitSync -->|超過上限| Block429

    LimitPair -->|檢驗通過| GuardPayload
    LimitSync -->|檢驗通過| GuardPayload{檢查 Payload 大小<br/>上限 500 KB}

    GuardPayload -->|超出大小| Block413[回傳 413 Payload Too Large]
    GuardPayload -->|通過檢驗| GuardPasskey{金鑰格式檢驗<br/>Zod Schema}

    GuardPasskey -->|格式無效| Block400[回傳 400 Bad Request]
    GuardPasskey -->|驗證通過| CheckVersion{版本比對<br/>clientVersion vs redisVersion}

    CheckVersion -->|clientVersion < redisVersion| Return409[回傳 409 Conflict<br/>附帶雲端最新資料]
    Return409 --> ClientMerge[[前端 Hook 自動攔截 409<br/>執行 ID 聯集 + LWW 合併]]
    ClientMerge --> ClientRepush[帶上新版號自動再次推播<br/>零彈窗・使用者無感]

    CheckVersion -->|clientVersion >= redisVersion| ProcessDB[[執行 Upstash Redis 寫入<br/>version + 1]]
    ProcessDB --> Success([回傳 200 成功])
    ProcessDB -.->|發生未預期異常| TriggerWebhook[[非同步觸發 Discord 告警]]
    TriggerWebhook --> Block500[回傳 500 內部錯誤]
```

## 7. 後台數據觀測規劃 (`/admin`)

無需複雜管理系統，提供極簡自帶防護之 `/admin` 儀表板，專門監看同步狀態與配額消耗。

### 存取防禦
- 透過 `app/admin/page.tsx` 實作為 Server Component。
- 檢查 URL 查詢參數（如 `?key=xxx`）或 Cookie，與伺服器端環境變數 `ADMIN_SECRET_KEY` 比對；若不符直接回傳 `notFound()` 或 401，對外隱蔽後台存在。

### 觀測指標卡片
1. **活躍金鑰總數 (Active Passkeys)**：當前系統中總共有多少個活躍同步裝置群組。
2. **今日 API 請求計數 (Daily API Usage)**：累計呼叫次數 vs Upstash 10,000 次/日免費上限水位。
3. **儲存容量估算 (Storage Usage)**：所有金鑰 Payload 總字元數，呈現壓縮成效。
4. **最近同步稽核日誌 (Recent Sync Activity)**：列出最近 10 筆同步事件（時間戳記、Passkey 遮罩、Payload 大小、版本號）。

## 8. 專案分層與模組規劃

```
next-calo-lite/
├── app/
│   ├── api/
│   │   └── sync/
│   │       ├── pair/
│   │       │   └── route.ts     # 配對與金鑰初始化端點（嚴格限流 5 次/分）
│   │       └── route.ts         # 同步主要端點（限流 60 次/分、409 衝突比對）
│   └── admin/
│       └── page.tsx             # 私有監控儀表板（Server Component）
├── components/
│   └── sync/
│       ├── SyncModal.tsx        # 同步設定彈窗（SVG QR Code 展示、文字金鑰輸入）
│       └── SyncStatusBadge.tsx  # 頂部導航欄微型狀態指示燈（已同步 / 同步中 / 離線）
├── hooks/
│   └── use-cross-device-sync.ts # 跨裝置同步 Hook（visibility、409 自動融合、防抖推送）
├── lib/
│   ├── dal/
│   │   └── sync.ts              # Upstash Redis 讀寫封裝與版號管理
│   ├── validations/
│   │   └── sync.ts              # Zod Schema 請求體驗證
│   └── utils/
│       ├── sync-merge.ts        # ID 聯集與 LWW (Last-Write-Wins) 合併演算法
│       └── compression.ts       # lz-string.compressToBase64 封裝
```

## 9. 實作推進時間軸 (Milestone Timeline)

```mermaid
timeline
    title 方案 A 落地推進時間軸
    Phase 1 : 基礎建設與金鑰設定 : 註冊 Upstash 東京區並取得憑證 : 安裝依賴套件 : 設定環境變數
    Phase 2 : 後端防護與 API 實作 : 完成 /api/sync 與 /api/sync/pair : 實作分級限流與版本樂觀鎖 : 接入 Discord 告警
    Phase 3 : 前端演算法與 Hook 串接 : 實作 LWW 合併與 409 自動重試 : 撰寫 useCrossDeviceSync Hook : 綁定 visibilitychange
    Phase 4 : UI 介面與後台觀測 : 開發 SettingsModal 開關與 SVG QR Code : 支援原生 BarcodeDetector : 建立 /admin 監控面板
```

---

## 附錄：風險備忘與對策

1. **版本競爭與多裝置離線編輯**：
   - 透過 `clientVersion` 與 `redisVersion` 偵測併發衝突。遇 409 時前端 Hook 自動進行 ID 聯集與最新欄位合併後重送，免除彈窗干擾。
2. **免費額度耗盡保護**：
   - 若 Upstash 每日 10,000 次請求用盡，API 返回友善狀態碼，前端優雅降級為「僅本機離線可用」，不中斷使用者正常記帳功能。
3. **iOS Standalone PWA 儲存空間隔離對策**：
   - iOS 系統對「Safari 瀏覽器」與「已安裝至主畫面之 PWA」採獨立隔離的 IndexedDB 與 LocalStorage。
   - 介面設計上提供「相機掃碼」與「6 碼文字金鑰」雙模式。已安裝 PWA 之使用者，引導至 PWA 內直接輸入 6 碼文字金鑰綁定，避開 Safari 沙盒分裂問題。