# CaloLite 專案文件導航手冊 (Documentation Index)

本目錄 (`docs/`) 彙整 CaloLite 的架構設計、美學規範、開發藍圖與歷史交付紀錄。為確保協作者與 AI 能快速取得精確上下文，各文件明確劃分職責邊界：

---

## 📂 文件職責速查表

| 文件名稱 | 核心職責 (Core Responsibility) | 適用閱讀情境 |
| :--- | :--- | :--- |
| **[`docs/PRIORITY.md`](PRIORITY.md)** | **規劃規格書與優先級防線 (Planning & DoD)**<br>定義當前與下一階段開發任務、詳細規格、驗收標準 (DoD) 與嚴禁跨越之架構防線。 | 準備開發新功能、確認規格細節、評估功能範疇時。 |
| **[`docs/CHANGELOG.md`](CHANGELOG.md)** | **歷史交付成果與版本履歷 (Changelog & Features)**<br>記載所有已通過驗收並正式落地的功能清單與架構細節。 | 盤點既有功能、確認系統現有能力、追蹤演進歷史時。 |
| **[`docs/DESIGN.md`](DESIGN.md)** | **Cal.com 現代 SaaS 介面設計規範**<br>定義全站排印 (Typography)、設計 Token、色彩階層、圓角節奏與微互動觸感。 | 調整 UI 元件、新增視覺元素、檢查樣式一致性時。 |
| **[`docs/AI_RULES.md`](AI_RULES.md)** | **AI 協作原則與高風險技術禁令**<br>明定單頁優先、零過度抽象、嚴禁引入 Redux/Zustand、嚴禁引入外部雲端資料庫等核心鐵律。 | AI 啟動開發、評估技術棧選型與客戶端邊界時。 |
| **[`docs/MOBILE_BROWSER_QUIRKS.md`](MOBILE_BROWSER_QUIRKS.md)** | **行動端踩坑與排版防禦經驗庫**<br>記錄 iOS Safari / Chrome 虛擬鍵盤彈出收合破版、滾動位移、Safe Area 與持久儲存修復方案。 | 處理行動端鍵盤排版異常、排查 Safari 偶發破版時。 |
| **[`docs/plans/`](plans/)** | **未來功能與架構演進規劃專區 (Future Plans)**<br>收納「方案 A 個人同步金鑰規劃書 (`SYNC_PASSKEY_IMPLEMENTATION_PLAN.md`)」、「跨裝置同步架構評估書 (`SYNC_PLANS.md`)」與「身體指標追蹤規劃書 (`BODY_METRICS_TRACKING_PLAN.md`)」。 | 評估未來新功能架構、設定多裝置漫遊或身體數據擴充時。 |
| **[`docs/execution-records/`](execution-records/)** | **歷史執行軌跡存檔與架構決策 (ADR)**<br>存放各階段執行脈絡與重大架構決策記錄（`decisions/`，如儲存策略、拒絕飲水功能決策）。 | 回溯過往重大決策推導脈絡、查閱技術定案理由時。 |

---

## 🔄 文件協作工作流規範 (Documentation Workflow)

為避免文件資訊割裂或重複陳舊，在功能開發時請遵循以下工作流：

```mermaid
graph TD
    A[讀取 docs/PRIORITY.md 確認當前 P 級規格與 DoD] --> B[實作程式碼並進行自我驗證]
    B --> C[完成驗收測試]
    C --> D[1. 在 docs/PRIORITY.md 勾選 DoD 方格並更新狀態]
    D --> E[2. 同步將完整功能交付細節記載至 docs/CHANGELOG.md]
```

1. **規劃與驗收在 `PRIORITY.md`**：開發前以 `PRIORITY.md` 的規格為準；功能完成後將對應 DoD 方格更新為 `[x]`。
2. **交付歷史在 `CHANGELOG.md`**：完成驗收後，必須將新功能寫入 `CHANGELOG.md`，保持歷史履歷連貫完整。
