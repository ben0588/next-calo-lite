# CaloLite 專案文件導航手冊 (Documentation Index)

本目錄 (`docs/`) 彙整 CaloLite 的架構設計、美學規範、開發藍圖與歷史交付紀錄。為確保協作者與 AI 能快速取得精確上下文，各文件明確劃分職責邊界：

---

## 📂 文件職責速查表

| 文件名稱 | 核心職責 (Core Responsibility) | 適用閱讀情境 |
| :--- | :--- | :--- |
| **[`docs/ROADMAP.md`](ROADMAP.md)** | **產品路線圖與演進藍圖 (Roadmap & DoD)**<br>定義四階段開發里程碑、驗收標準 (DoD)、已完成功能矩陣與架構防線。 | 準備開發新功能、確認規格細節、評估功能範疇與優先級時。 |
| **[`docs/CHANGELOG.md`](CHANGELOG.md)** | **歷史交付成果與版本履歷 (Changelog & Features)**<br>記載所有已通過驗收並正式落地的功能清單與架構細節。 | 盤點既有功能、確認系統現有能力、追蹤演進歷史時。 |
| **[`docs/DESIGN.md`](DESIGN.md)** | **Apple-design-analysis 現代介面設計規範**<br>定義全站排印 (Typography)、設計 Token、色彩階層、圓角節奏與微互動觸感。 | 調整 UI 元件、新增視覺元素、檢查樣式一致性時。 |
| **[`docs/AI_RULES.md`](AI_RULES.md)** | **AI 協作原則與高風險技術禁令**<br>明定單頁優先、零過度抽象、嚴禁引入 Redux/Zustand、嚴禁引入外部雲端資料庫等核心鐵律。 | AI 啟動開發、評估技術棧選型與客戶端邊界時。 |
| **[`docs/MOBILE_BROWSER_QUIRKS.md`](MOBILE_BROWSER_QUIRKS.md)** | **行動端踩坑與排版防禦經驗庫**<br>記錄 iOS Safari / Chrome 虛擬鍵盤彈出收合破版、滾動位移、Safe Area 與持久儲存修復方案。 | 處理行動端鍵盤排版異常、排查 Safari 偶發破版時。 |
| **[`docs/plans/`](plans/)** | **功能與架構規劃專區 (Architecture Plans)**<br>按生命週期劃分為三個子目錄：<br>• `completed/`：已完成交付（多維度趨勢、身體數據、跨裝置同步、[智慧餐別時段聯動與即時補全](plans/completed/MEAL_TAGS_AUTOCOMPLETE_PLAN.md)）<br>• `future/`：待開發規劃（[雲端同步註冊名額限制與配額防禦](plans/future/REGISTRATION_QUOTA_PLAN.md)）<br>• `history/`：歷史備選方案封存（Passkey 配對、初版同步評估） | 評估新功能架構、檢閱技術實作方案或回溯歷史備選方案時。 |
| **[`docs/execution-records/`](execution-records/)** | **歷史執行軌跡存檔與架構決策 (ADR)**<br>存放各階段執行脈絡與重大架構決策記錄（`decisions/`，如儲存策略、拒絕飲水決策、[標籤刪除機制評估](execution-records/decisions/2026-09-27_evaluation-of-tag-deletion-feature.md)）。 | 回溯過往重大決策推導脈絡、查閱技術定案理由時。 |
| **[`docs/spec/`](spec/)** | **功能規格與流程圖庫 (Specifications)**<br>記載全站各模組之詳細規格、時序圖、狀態機與 API 邊界合約（含第三方登入與同步）。 | 查閱特定功能詳細行為、交互邏輯與驗收基準時。 |
| **[`docs/JITTER_PRODUCT_VIDEO_SCRIPTS.md`](JITTER_PRODUCT_VIDEO_SCRIPTS.md)** | **Jitter 產品動態展示片腳本與動效指南**<br>提供 16:9 橫向宣傳影片 5 套不同分鏡腳本、Apple 視覺色彩規範與 Jitter 動效參數。 | 製作宣傳短片、展示動態 Demo、設計社交媒體推廣素材時。 |
| **[`docs/REMOTION_VIDEO_WORKFLOW.md`](REMOTION_VIDEO_WORKFLOW.md)** | **Remotion 產品宣傳片自研管線與代碼調研指南**<br>純代碼程式化 3D 產品宣傳片製作、代碼庫文案調研、無切邊截圖與 MP4/WebM 雙編碼匯出流程。 | 製作高質感程式化 3D 產品展示影片、調研產品賣點與匯出官方宣傳片時。 |
| **[`docs/notes/`](notes/)** | **技術整合與個人開發筆記 (Developer Guides & Notes)**<br>記載關鍵套件（NextAuth v5、Upstash Redis、限流演算法等）之底層原理、生命週期、踩坑避雷與個人學習心得。 | 學習技術細節、回溯套件整合觀念或作為個人筆記查閱時。 |


---

## 🔄 文件協作工作流規範 (Documentation Workflow)

為避免文件資訊割裂或重複陳舊，在功能開發時請遵循以下工作流：

```mermaid
graph TD
    A[讀取 docs/ROADMAP.md 確認當前階段規格與 DoD] --> B[實作程式碼並進行自我驗證]
    B --> C[完成驗收測試]
    C --> D[1. 在 docs/ROADMAP.md 勾選方格並更新狀態]
    D --> E[2. 同步將完整功能交付細節記載至 docs/CHANGELOG.md]
    D --> F[3. 將對應規劃書由 future/ 移至 completed/]
```

1. **規劃與驗收在 `ROADMAP.md`**：開發前以 `ROADMAP.md` 的規格為準；功能完成後將對應方格更新為 `[x]`。
2. **交付歷史在 `CHANGELOG.md`**：完成驗收後，必須將新功能寫入 `CHANGELOG.md`，保持歷史履歷連貫完整。
3. **規劃書生命週期維護**：功能完成後，對應規劃書更新為 `✅ 已驗收完成 (Completed)` 並移入 `docs/plans/completed/`。
