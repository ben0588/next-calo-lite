# 方案 A：個人同步金鑰實作規劃書 (Sync Passkey Implementation Plan)
> **Last updated**：2026-09-11

本規劃書旨在為 CaloLite 落地「方案 A：個人同步金鑰 (Sync Passkey)」跨裝置雙向同步功能。兼顧 Local-First 極致響應速度、零密碼配對體驗、伺服器防爆限流，以及輕量後台數據觀測。

## 1. 外部服務與金鑰準備清單

本架構選用 Upstash Serverless Redis 作為雲端中繼儲存庫，所有服務均享有永久免費額度（Generous Free Tier）。

| 服務名稱 | 用途 | 取得項目 / 金鑰格式 | 取得方式 |
| :--- | :--- | :--- | :--- |
| **Upstash Redis** | 雲端鍵值資料儲存與限流計算 | `UPSTASH_REDIS_REST_URL`<br/>`UPSTASH_REDIS_REST_TOKEN` | 註冊 [Upstash Console](https://console.upstash.com/)，建立 Database（選取離台灣最近的 `ap-southeast-1` 新加坡區域），於 REST API 區塊複製 URL 與 Token。 |
| **自訂 Admin 金鑰** | `/admin` 私有後台保護 | `ADMIN_SECRET_KEY` | 開發者自行產生一組 32 位元高強度隨機字串（如 `openssl rand -hex 16`）。 |
| **Discord Webhook**<br/>（選用，建議） | 伺服器異常與容量即時告警 | `DISCORD_ALERT_WEBHOOK_URL` | 在個人的 Discord 伺服器文字頻道點擊「設定」$\rightarrow$「整合」$\rightarrow$「建立 Webhook」取得推播網址。 |

## 2. 套件依賴安裝

專案需安裝以下 4 個輕量套件：

```bash
npm install @upstash/redis @upstash/ratelimit lz-string qrcode.react
npm install --save-dev @types/lz-string
```

### 套件職責說明
- `@upstash/redis`：透過純 HTTP REST 操作 Redis，無連線池維持成本，專為 Serverless / Edge 設計。
- `@upstash/ratelimit`：基於滑動視窗（Sliding Window）的 IP 限流演算法，阻擋惡意腳本與高頻刷量。
- `lz-string`：高效 UTF-16 / Base64 字串壓縮函式庫，將 JSON 體積壓縮 70% ~ 80%，節省頻寬與 DB 空間。
- `qrcode.react`：在電腦螢幕渲染同步配對 QR Code，讓手機掃描即完成綁定。

## 3. 環境變數設定

### 本地開發環境 (`.env.local`)
```env
# Upstash Redis REST 連線
UPSTASH_REDIS_REST_URL="https://your-db-name.upstash.io"
UPSTASH_REDIS_REST_TOKEN="AXXXAAInc..."

# 後台存取保護密鑰
ADMIN_SECRET_KEY="calo_admin_secret_super_safe_key"

# 伺服器主動告警 Webhook（選用）
DISCORD_ALERT_WEBHOOK_URL="https://discord.com/api/webhooks/..."
```

### Vercel 線上部署
- 於 Vercel 專案後台 `Settings` $\rightarrow$ `Environment Variables` 填入上述 4 組變數。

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
    Note over User,Redis: 階段一：初次金鑰產生與掃碼配對
    User->>PC: 打開 SettingsModal 啟用「雲端同步開關」
    PC->>API: 請求註冊金鑰（產生 CALO-8888）
    API->>Redis: 初始化鍵值紀錄
    API-->>PC: 註冊成功，回傳配對參數
    PC->>PC: 本地儲存金鑰並顯示 QR Code
    Phone->>Mob: 打開手機掃描桌機 QR Code
    Mob->>API: 攜帶金鑰拉取完整資料
    API->>Redis: 讀取最新 Payload
    Redis-->>API: 回傳壓縮 JSON
    API-->>Mob: 解壓並回傳
    Mob->>Mob: 寫入手機 IndexedDB，配對完成
    end

    rect rgb(255, 249, 196)
    Note over Phone,Redis: 階段二：日常手機記帳（背景靜默推送）
    Phone->>Mob: 外出新增午餐紀錄
    Mob->>Mob: 瞬間寫入 IndexedDB（零延遲）
    Mob--)API: 防抖延遲 2 秒，非同步推送壓縮資料
    API->>Redis: 更新 Payload，遞增版本號
    end

    rect rgb(232, 245, 233)
    Note over User,Redis: 階段三：桌機回到分頁（喚醒感知拉取）
    User->>PC: 滑鼠切回 CaloLite 分頁（觸發 visibilitychange）
    PC->>API: 查詢雲端最新版本號
    API->>Redis: 比對版本
    Redis-->>API: 發現雲端版本較新
    API-->>PC: 回傳最新資料
    PC->>PC: 執行 ID 聯集與 LWW 合併，即時渲染
    end
```

## 6. 防爆與限流核心邏輯 (Flowchart)

所有進入 `/api/sync` 的請求皆依序通過三道防護鎖：

```mermaid
flowchart TD
    Start([用戶端請求抵達]) --> GuardRateLimit{檢查 1：IP 限流<br/>每分鐘上限 60 次}
    
    GuardRateLimit -->|超過上限| Block429[回傳 429 Too Many Requests]
    GuardRateLimit -->|在限額內| GuardPayload{檢查 2：Payload 大小<br/>上限 500 KB}

    GuardPayload -->|超出大小| Block413[回傳 413 Payload Too Large]
    GuardPayload -->|通過檢驗| GuardPasskey{檢查 3：金鑰驗證<br/>Zod Schema}

    GuardPasskey -->|格式無效| Block400[回傳 400 Bad Request]
    GuardPasskey -->|驗證通過| ProcessDB[[執行 Upstash Redis 讀寫]]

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
│   │       └── route.ts         # 同步主要端點（GET 拉取、POST 推送，含限流與大小校驗）
│   └── admin/
│       └── page.tsx             # 私有監控儀表板（Server Component）
├── components/
│   └── sync/
│       ├── SyncModal.tsx        # 同步設定彈窗（QR Code 展示、掃碼輸入）
│       └── SyncStatusBadge.tsx  # 頂部導航欄微型狀態指示燈（已同步 / 同步中 / 離線）
├── hooks/
│   └── use-cross-device-sync.ts # 跨裝置同步 Hook（visibilitychange、focus、防抖推送）
├── lib/
│   ├── dal/
│   │   └── sync.ts              # Upstash Redis 讀寫封裝與版號管理
│   ├── validations/
│   │   └── sync.ts              # Zod Schema 請求體驗證
│   └── utils/
│       ├── sync-merge.ts        # ID 聯集與 LWW (Last-Write-Wins) 合併演算法
│       └── compression.ts       # lz-string 壓縮/解壓縮封裝
```

## 9. 實作推進時間軸 (Milestone Timeline)

```mermaid
timeline
    title 方案 A 落地推進時間軸
    Phase 1 : 基礎建設與金鑰設定 : 註冊 Upstash 並取得憑證 : 安裝依賴套件 : 設定環境變數
    Phase 2 : 後端防護與 API 實作 : 完成 /api/sync 路由 : 實作 IP 限流與大小校驗 : 接入 Discord 告警
    Phase 3 : 前端演算法與 Hook 串接 : 實作 LWW 合併演算法 : 撰寫 useCrossDeviceSync Hook : 綁定 visibilitychange
    Phase 4 : UI 介面與後台觀測 : 開發 SettingsModal 開關與 QR Code : 建立 /admin 監控面板 : 跨裝置聯調驗收
```

---

## 附錄：風險備忘與對策

1. **多裝置同時離線編輯衝突**：
   - 採用以欄位為粒度之 `updatedAt` LWW (Last-Write-Wins) 比對，確保任一裝置更新皆以最新時間戳為準，絕不發生單筆整包覆蓋遺失。
2. **免費額度耗盡保護**：
   - 若 Upstash 每日 10,000 次請求用盡，API 返回友善狀態碼，前端優雅降級為「僅本機離線可用」，不中斷使用者正常記帳功能。
