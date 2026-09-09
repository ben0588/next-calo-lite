# CaloLite 跨裝置資料同步方案評估書 (Cross-Device Sync Architecture)

本文件專為 CaloLite 未來解決「電腦 Web 版」與「手機 PWA」雙向資料無縫同步之架構評估而建立。  
旨在**不引入龐大複雜的會員帳號管理系統**的前提下，探討最極簡、安全、低維護且相容 Local-First（本機優先）特性的資料同步技術路線。

---

## 🎯 核心訴求與邊界守則

1. **使用者無感體驗**：
   - 僅在初次設定或更換裝置時需要配對一次，後續**自動背景靜默同步（Silent Background Sync）**，嚴禁每次開啟都要重新輸入密碼或代碼。
2. **零複雜會員系統**：
   - 杜絕繁重的 NextAuth、User 表、Session 管理、重設密碼與後台會員審核系統。
3. **Local-First 優先**：
   - 離線時依然能秒開並寫入 IndexedDB；連網時自動在背景完成衝突檢驗與資料合併。
4. **零/極低營運成本**：
   - 優先選用具備永久免費額度（Generous Free Tier）之 Serverless 雲端基礎設施。

---

## 📊 三大方案綜合評估矩陣 (Architecture Comparison)

| 評估維度 | 方案 A：個人同步金鑰 (Sync Passkey) ⭐ 推薦 | 方案 B：個人 Google Drive (AppData) | 方案 C：WebRTC / 局域網 P2P 快傳 |
| :--- | :--- | :--- | :--- |
| **心智模型** | 類似「金鑰配對」，一次綁定永久靜默同步 | 使用者自備雲端，程式靜默讀寫專屬目錄 | 類似「AirDrop / 區域快傳」，掃碼即傳 |
| **初次配對體驗** | 極高（輸入 6 碼或手機掃描電腦螢幕 QR Code） | 中（需彈出 Google OAuth 授權視窗） | 高（手機掃描電腦螢幕即刻建立連線） |
| **後續同步手感** | **完全自動**（背景靜默雙向同步） | **完全自動**（背景靜默拉取與推送） | **手動觸發**（兩台裝置必須同時在線） |
| **離時差同步** | ✅ **支援**（中午外出手機記，晚上回家電腦自動更新）| ✅ **支援**（非同步雲端中繼） | ❌ **不支援**（兩端必須同時連線） |
| **伺服器與資料庫**| 需 Serverless DB（如 Cloudflare D1 / Supabase） | **完全零伺服器**（存在使用者自己硬碟） | **完全零伺服器**（僅需公開 STUN/Signaling）|
| **維護成本** | 極低（表結構僅 1 張，無業務邏輯） | 中（需維護 Google OAuth Token 刷新與審查）| 低（但 NAT 穿透偶發失敗） |
| **隱私與安全** | 高（金鑰哈希處理，可支援客戶端 E2E 加密） | 極高（開發者完全接觸不到使用者資料） | 極高（點對點加密直傳，不經過伺服器） |

---

## 🛠️ 方案 A 詳細剖析：個人同步金鑰 (Sync Passkey) ⭐ 最推薦

### 1. 運作流程與使用者體驗 (UX Flow)

```mermaid
sequenceDiagram
    autonumber
    actor User as 使用者 (電腦端)
    participant PC as 電腦瀏覽器 (IndexedDB)
    participant Cloud as 雲端 Serverless DB
    actor PhoneUser as 使用者 (手機 PWA)
    participant Mobile as 手機 PWA (IndexedDB)

    Note over PC,Cloud: 【第一步：初次產生金鑰】
    User->>PC: 點擊設定「啟用雲端同步」
    PC->>Cloud: 請求配對，產生隨機金鑰 (如 CALO-9527)
    Cloud-->>PC: 註冊成功，產生 QR Code
    PC->>PC: 將 CALO-9527 保存於本機 LocalStorage

    Note over PhoneUser,Cloud: 【第二步：手機一次性配對 (僅需一次)】
    PhoneUser->>Mobile: 打開手機 PWA，掃描電腦螢幕 QR Code
    Mobile->>Mobile: 將 CALO-9527 保存於手機 LocalStorage
    Mobile->>Cloud: 攜帶 CALO-9527 拉取完整資料
    Cloud-->>Mobile: 回傳最新資料並寫入手機 IndexedDB

    Note over Mobile,PC: 【第三步：後續日常完全自動化 (無感靜默)】
    PhoneUser->>Mobile: 中午外出用餐，手機記錄：牛肉麵 650 kcal
    Mobile->>Mobile: 本機 IndexedDB 瞬間寫入 (3秒速記)
    Mobile--)Cloud: 背景非同步推播更新 (攜帶 CALO-9527)
    User->>PC: 晚上回到家打開電腦瀏覽器
    PC--)Cloud: 背景發送輪詢檢查 (Check Updated Timestamp)
    Cloud-->>PC: 發現有新版本，回傳最新資料
    PC->>PC: 自動合併更新，首頁進度條即時更新！
```

### 2. 關於「是否每次都要輸入代碼？」的解答
* **答案：絕對不需要！只有第一次需要配對。**
* 手機掃描 QR Code 或輸入一次代碼後，該金鑰（Passkey）會永久儲存在手機的 `localStorage`。
* 只要不主動清除瀏覽器快取，每次打開 App、每次新增/刪除食物，程式都會在背景自動攜帶金鑰完成同步。

### 3. 技術架構選型
* **資料庫選型（永久免費額度）**：
  * **選項 1：Cloudflare D1 (Serverless SQLite)**
    - 每天 500 萬次讀取、10 萬次寫入免費，效能極高（邊緣 Edge 節點毫秒響應）。
  * **選項 2：Supabase (PostgreSQL)**
    - 免費方案提供 500MB 儲存空間與 5 萬月活躍使用者，內建 Row Level Security (RLS)。
  * **選項 3：Upstash Redis**
    - 每天 10,000 次指令免費，非常適合直接儲存壓縮後的 JSON Blob。
* **資料表結構設計 (極致簡約，只需 1 張表)**：
  ```sql
  CREATE TABLE sync_records (
      passkey_hash VARCHAR(64) PRIMARY KEY, -- 金鑰 SHA-256 雜湊
      data_payload TEXT NOT NULL,           -- 加密或壓縮後的完整 JSON 資料
      data_version INTEGER DEFAULT 1,       -- 版本遞增號，避免併發覆蓋
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );
  ```

---

## 🛠️ 方案 B 詳細剖析：使用者自備 Google Drive (AppData)

### 1. 運作流程
* 利用 Google Drive API 提供的特殊範圍：`https://www.googleapis.com/auth/drive.appdata`。
* 此目錄是各 App 的「隱藏沙盒區」，使用者在個人的 Google 雲端硬碟不會看到零散的 `.json` 雜檔。
* 電腦與手機各自登入自己的 Google 帳號一次，CaloLite 自動在背景讀寫 `calo-backup.json`。

### 2. 優缺點評估
* **優點**：
  - 開發者**零資料庫成本、零伺服器維護**。
  - 使用者完全擁有資料所有權，隱私極致透明。
* **缺點**：
  - 初次需彈出 Google OAuth 授權視窗，需向 Google Cloud Console 申請 OAuth Client ID。
  - 長期使用可能面臨 Refresh Token 過期需要重新授權的問題。

---

## 🛠️ 方案 C 詳細剖析：WebRTC / 局域網 P2P 快傳

### 1. 運作流程
* 類似 AirDrop，手機與電腦在同一區域網路下（或透過公開 STUN 伺服器建立點對點 WebRTC 頻道）。
* 電腦展示 QR Code（內含 WebRTC 連線信令 Offer），手機掃描後完成直接通訊，兩端 IndexedDB 直接記憶體對記憶體串流同步。

### 2. 優缺點評估
* **優點**：完全沒有任何雲端資料庫，資料直接在手機與電腦間傳遞。
* **缺點（致命限制）**：
  - **無法實現「離時差同步」**：使用者中午在外用手機吃飯，必須回家電腦開著、手機開著才能同步；無法在電腦休眠時保留雲端狀態。

---

## 💡 衝突解決策略 (Conflict Resolution)

跨裝置同步最常見的問題：「如果我在手機記錄了中餐，又在電腦記錄了點心，該以誰為準？」
為維持 CaloLite 輕量本色，建議採取：

1. **以 Entry ID 為基準的增量合併（Union by ID）**：
   - 每一筆飲食紀錄都有獨一無二的時間戳或 UUID (`id: "1725760000000"`）。
   - 同步時並非粗暴的整包覆蓋，而是執行聯集合併（保留兩邊的所有 Entry ID），並依據 `createdAt` 降序排列。
2. **目標設定與 Profile 以最新時間戳為準（Last-Write-Wins, LWW）**：
   - 目標熱量與個人身體維度若有變更，以 `updatedAt` 較新的版本覆蓋。

---

## 📊 Admin 管理與數據觀測途徑 (Admin & Metrics)

### 1. Local-First 架構的伺服器零負擔特質
* **完全單機使用者 = 0 伺服器請求**：
  在 Local-First 架構下，未點擊「啟用同步」的使用者，所有操作皆 100% 在本機 IndexedDB 完成。即使有一萬名單機使用者，對雲端資料庫造成的流量與維護負擔依然是完美的「零」。
* **僅服務有跨裝置需求的群組**：
  只有點擊生成 Passkey 的使用者才會觸發雲端儲存，資料庫容量與寫入頻率極度收斂。

### 2. 開發者核心觀測指標 (Metrics)
未來身為開發者，只需掌握以下四大宏觀數據，即可完全掌控雲端健康度：
1. **已配對金鑰總數 (Total Sync Keys)**：累積有多少組裝置建立了跨端同步。
2. **近 7 日活躍同步組數 (7-Day Active Keys)**：過去一週內有實際發送更新請求的金鑰數（計算公式：`SELECT COUNT(*) FROM sync_records WHERE updated_at > datetime('now', '-7 days')`）。
3. **每日請求吞吐量 (Daily Request Volume)**：拉取（GET）與推送（POST）的每日總次數。
4. **雲端儲存負載 (Total Payload Size)**：目前資料庫中所有 JSON 字串的總容量（通常千人規模仍低於 10 MB）。

### 3. 推薦的後台觀測方式
* **途徑 A（首選推薦：0 行程式碼，直接看官方儀表板）**：
  - 若選用 **Cloudflare D1** 或 **Supabase**，官方 Dashboard 內建極致精美的即時統計圖表：
    - 即時 Requests / 秒、讀寫次數統計、回應延遲（Latency）、錯誤率（4xx/5xx）。
    - 內建視覺化 Table Editor，登入後即可直接檢視資料庫即時狀態，完全不需要耗費心力自建後台系統。
* **途徑 B（自建極簡 `/admin` 私有路由）**：
  - 若未來希望在自己網域內快速瞥一眼核心數據：
    - 建立單一受保護路由 `/admin`。
    - 透過環境變數 `ADMIN_SECRET_KEY` 或 HTTP Basic Auth 進行存取防禦，杜絕外部爬蟲。
    - 執行兩條輕量 SQL 呈現極簡文字卡片即可。

---

## 🛡️ 伺服器防爆、限流與主動告警機制 (Safety & Alerting)

### 1. 為什麼 Serverless 其實「炸不了」？
傳統虛擬主機（VPS / 實體主機）常因突發流量導致單一 CPU 負載 100% 當機。而現代架構（Vercel Edge + Cloudflare D1）：
- **無實體伺服器當機問題**：由全球數千個邊緣節點動態承載請求，彈性伸縮。
- **免費額度極為充裕**：Cloudflare D1 每日提供 **5,000,000 次讀取、100,000 次寫入** 免費額度，足夠支撐上萬名活躍使用者天天跨裝置同步。

### 2. 防範惡意刷量與防爆三道鎖
1. **前端防抖機制 (Debounced Sync)**：
   - 使用者在手機連續快速輸入 3 筆食物時，前端不會連續發送 3 次 API。
   - 設定 2 秒防抖（Debounce），待使用者停下手勢後，將該次變更打包為一筆請求批次推送，大幅節省 70% 以上的 API 呼叫。
2. **後端頻率限流 (Rate Limiting)**：
   - 於 Next.js Sync API 端點加入 IP 限流機制（例如：單一 IP 每分鐘最多允許 60 次請求）。
   - 若偵測到異常腳本或惡意爬蟲，立即回傳 `429 Too Many Requests`，確保資料庫不被灌爆。
3. **大小邊界防護 (Payload Size Guard)**：
   - 限制單次上傳之 JSON 字串大小（例如上限 500 KB，相當於可容納數萬筆飲食紀錄）。
   - 超過大小限制直接阻擋，防止惡意超大檔案攻擊。

### 3. 開發者告警通知策略 (Alerting Strategy)
無需自建繁瑣的 SMTP 郵件伺服器，建議採以下雙軌告警：
* **官方免費額度閾值通知（預防費用超標）**：
  - 在 Cloudflare 或 Supabase 後台勾選「當本月免費額度使用達 80% 時，自動發送 Email 至開發者信箱」，輕鬆預警。
* **即時 Webhook 推播（伺服器異常/Timeout 即刻感知）**：
  - 當 Sync API 出現連續 Timeout 或 5xx 例外錯誤時，由後端非同步觸發一條免費 Webhook。
  - 直接推播至開發者的 **Discord 專屬頻道、Telegram Bot 或 LINE Notify**，手機 1 秒收到異常通知，比 Email 更即時且零維護負擔。

---

## 📌 未來落地決策建議

若未來正式啟動跨裝置同步開發：
* **首選路線**：**方案 A（Cloudflare D1 / Supabase + 6 碼配對金鑰）**。
* **實作時程**：可排定於 **P5 階段** 進行。
* **分步交付**：
  - Step 1: 建立極簡 Sync API Route（內建 Rate Limiting 與 Payload 檢查）。
  - Step 2: 在 `SettingsModal` 增加「產生同步碼 / 輸入同步碼」介面與 QR Code 渲染。
  - Step 3: 在 `calo-provider.tsx` 整合背景防抖同步（Debounced Sync）。
  - Step 4: 在 Cloudflare / Supabase 配置 80% 免費額度告警與 Webhook 異常推播。
