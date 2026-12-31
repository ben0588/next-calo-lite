# CaloLite (輕卡日記) - 產品演進藍圖與技術規範 (Product Roadmap)

本文件定義 CaloLite 的核心交付邊界與階段演進藍圖。所有後續功能擴展與 AI 輔助開發，必須嚴格遵守以下路線圖矩陣與技術防線，嚴禁在現有階段未穩定前提前實作高階功能。

> [!IMPORTANT]
> **文件同步工作流**：
> 當任何功能完成開發並通過驗收標準 (DoD) 後：
> 1. 在本文件 (`docs/ROADMAP.md`) 勾選方格為 `[x]` 並更新矩陣狀態。
> 2. **同步將詳細交付清單與架構調整記載至 [`docs/CHANGELOG.md`](CHANGELOG.md)**，維持產品發布歷史足跡的完整性。
> 3. 規劃書生命週期依序歸檔於 `docs/plans/` 之 `completed/`、`future/` 與 `history/`。

---

## 🎯 產品核心三原則 (Core Tenets)

1. **極致 3 秒速記**：直覺雙欄輸入（食物名稱 + 熱量 kcal），點擊快捷標籤 1 秒帶入。
2. **本機優先 (Local-First)**：所有紀錄預設保存於瀏覽器本機端（IndexedDB），離線可用、隱私自主、零伺服器依賴。
3. **App-Shell 流暢手感**：視窗高度鎖定 100dvh，頂部導航與底部頁尾永遠穩固，清單獨立自適應滾動，杜絕畫面晃動。

---

## 🗺️ 產品演進總覽 (Milestone Matrix)

| 階段 | 模組 / 功能 | 狀態 | 技術規劃與交付文件 |
| :--- | :--- | :--- | :--- |
| **第一階段** | **P0 生命線**：速記、今日清單、單筆刪除、IndexedDB<br>**P1 體驗核心**：每日總攝取、目標進度條<br>**P2 功能擴充**：歷史日期切換、一鍵 JSON 備份還原<br>**基礎建設**：100dvh App-Shell、Apple-design-analysis 美學、PWA 離線安裝、快捷標籤 (Quick Chips) | ✅ **已驗收完成** | 詳見 [`docs/CHANGELOG.md`](CHANGELOG.md) |
| **第二階段** | **P1**：TDEE / BMR 科學試算小助手 (個人體態快取)<br>**P2**：蛋白質 (g) 可選填速記與雙指標聯動<br>**P3**：近 7 日熱量赤字與體脂代謝心理激勵 | ✅ **已驗收完成** | 詳見 [`docs/CHANGELOG.md`](CHANGELOG.md) |
| **第三階段** | **多維度熱量趨勢 (週 / 月 / 年)**：<br>• Apple-design-analysis `nav-pill-group` 膠囊分頁與 36x36 圓形翻頁<br>• 月度 28~31 天連續條形圖 (週末淡槽、自適應排版)<br>• 年度 12 個月月均柱狀圖 (點擊下鑽月視圖)<br>• 四大指標卡隨選取時段動態聚合聯動 | ✅ **已驗收完成** | [`docs/plans/completed/TREND_MULTI_TIMEFRAME_PLAN.md`](plans/completed/TREND_MULTI_TIMEFRAME_PLAN.md) |
| **第三階段 (擴充)** | **身體數據 (每日體重 / 腰圍) 追蹤計畫**：<br>• 每日限記 1 次體態指標 (體重/腰圍)<br>• SettingsModal 手風琴高對比開關 (預設關閉零干擾)<br>• 7 日 / 30 日 / 年度月均體態平滑折線圖 (零高度抖動)<br>• 備份 Payload 升級 v2 (雙向 LWW 合併) | ✅ **已驗收完成** | [`docs/plans/completed/BODY_METRICS_TRACKING_PLAN.md`](plans/completed/BODY_METRICS_TRACKING_PLAN.md) |
| **第四階段** | **第三方社交登入 (Google / LINE) + Upstash Redis 雲端同步**：<br>• [x] Phase 0 前置作業：`/terms` 服務條款頁、`/privacy` 隱私權大更新、計畫書 Body Metrics 資料模型補強<br>• [x] 登入 Dialog 含同意 Checkbox（Opt-in，未勾選禁用按鈕）<br>• [x] 1 年長效滾動 JWT Session，免去密碼與忘記密碼負擔<br>• [x] 多裝置並存不互踢 (Stateless Cookie)<br>• [x] 2 秒操作防抖合併與離場強制 Flush<br>• [x] Header 36px 圓形頭像與「永久刪除雲端資料 (保留本地)」 | ✅ **已驗收完成** | [`docs/plans/completed/SYNC_OAUTH_IMPLEMENTATION_PLAN.md`](plans/completed/SYNC_OAUTH_IMPLEMENTATION_PLAN.md) |
| **第五階段** | **智慧餐別時段聯動與食物即時補全 (Smart Meal Tags & Autocomplete)**：<br>• [x] 早/午/晚/點心 四餐別時間自動推導與切換膠囊 (容量擴增 4 倍，畫面維持 10 顆)<br>• [x] 食物名稱 1 字即時聯想下拉浮層 (Autocomplete)<br>• [x] 標籤列末端次級「＋更多」微型膠囊，喚起分類標籤抽屜 (Drawer)<br>• [x] `CaloEntry` 選填 `mealType` 向下完全相容，零額外設定開關<br>• [x] 今日明細清單微型餐別徽章標記 | ✅ **已驗收完成** | [`docs/plans/completed/MEAL_TAGS_AUTOCOMPLETE_PLAN.md`](plans/completed/MEAL_TAGS_AUTOCOMPLETE_PLAN.md) |
| **第六階段** | **雲端同步註冊名額限制與 Discord Webhook 智能運營**：<br>• [x] Zero-UI 架構：捨棄 `/admin` 頁面與個資負擔，直接以 Upstash Console 結合 Discord Webhook 運營<br>• [x] Redis Lua Script 原子性防競態名額卡控 (O(1) 佔位)<br>• [x] Discord Webhook 三級通知：新用戶加入進度條、額滿被拒警戒、Redis 系統連線異常告警 (帶 5 分鐘冷卻)<br>• [x] 登入 Modal 前置 UX 預警與 `<AuthErrorToast />` 友善提示 | ✅ **已驗收完成** | [`docs/plans/completed/REGISTRATION_QUOTA_PLAN.md`](plans/completed/REGISTRATION_QUOTA_PLAN.md) |
| **第七階段** | **常用標籤隱藏管理 (Tag Management)**：<br>• [x] 常用標籤抽屜管理模式，支援標籤隱藏排除與雲端同步合併<br>• 📦 運動標記日方案已移入歷史封存評估 | ✅ **已驗收完成** | [`docs/plans/completed/TAG_MANAGEMENT_DELETION_PLAN.md`](plans/completed/TAG_MANAGEMENT_DELETION_PLAN.md)<br>[`docs/plans/history/WORKOUT_DAY_MARKING_PLAN.md`](plans/history/WORKOUT_DAY_MARKING_PLAN.md) |
| **第八階段** | **Design System v2、深色模式、核心操作升級與全站 SEO**：<br>• [x] WCAG 2.2 AA 實測雙層語意色階與 OLED 深色模式 (`ThemeProvider` + Anti-FOUC)<br>• [x] QuickChips 一鍵直記 (`+`)、行內編輯、5 秒刪除 Undo 與全站零抖動 (Zero-Jitter)<br>• [x] 全站公開頁靜態預渲染 (`○ Static`)、獨立 `/tdee/` 著陸頁與 React 19 `<ViewTransition>`<br>• [x] 全站彈窗 Portal 隔離與第三方登入 (LINE/Google) 防卡死復原機制 | ✅ **已驗收完成** | 詳見 [`docs/DESIGN.md`](DESIGN.md) 與 [`docs/CHANGELOG.md`](CHANGELOG.md) |
| **歷史封存** | • 方案 A：純個人金鑰配對規劃書 (`SYNC_PASSKEY_IMPLEMENTATION_PLAN.md`)<br>• 初版三大同步方案架構評估書 (`SYNC_PLANS.md`) | 📦 **歷史封存** | [`docs/plans/history/`](plans/history/) |

---

## 🚀 進行中與已完成功能規格

### 1. 多維度熱量趨勢 (週 / 月 / 年) — ✅ 已驗收完成

- [x] **導航膠囊組**：嚴格遵循 `docs/DESIGN.md`，實作 `nav-pill-group`（`週` · `月` · `年`）與 36x36px 正圓翻頁按鈕。
- [x] **月度連續條形圖 (MonthlyBarChart)**：自適應排布單月 28~31 根每日細柱（5~7px），帶週末淡灰背景槽與達標/超標色階。
- [x] **年度月均柱狀圖 (YearlyBarChart)**：繪製 12 個月份的月均熱量柱，當前月份黑底高亮。
- [x] **雙向下鑽 (Drill-down)**：
  - 在年視圖點選月份 $\rightarrow$ 直達該月份之「月視圖」。
  - 在月視圖點選日期 $\rightarrow$ 錨定該日，下方飲食明細清單即時切換。
- [x] **動態指標卡聯動**：日均熱量、總赤字/盈餘、蛋白質與達標率隨選取維度動態聚合；年視圖自動呈現年度達標百分比。

---

### 2. 身體數據追蹤擴充 (Body Metrics Tracking) — ✅ 已驗收完成

- [x] **資料層與純 TS 邊界檢驗 (`lib/body-metrics.ts`)**：定版 `BodyMetricEntry`（`metric_YYYY-MM-DD` 唯一識別鍵），實作 LWW 合併與軟刪除機制。
- [x] **首頁極簡速記框 (`MetricQuickInput`)**：每日至多記錄 1 次體重或腰圍，未啟用時零干擾；支援未填項目淺色引導膠囊與 5 秒 Enter 快捷送出。
- [x] **設定開關手風琴 (`SettingsModal`)**：立體高對比 Toggle 開關控制體重與腰圍模組，支援自訂初始與目標值。
- [x] **全維度體態走勢圖**：
  - 週視圖 (`MicroTrend`)：體態原生 SVG 折線走勢與週變化量。
  - 月視圖 (`MonthlyBarChart`)：當月 30 日折線走勢與淨減重/增重。
  - 年視圖 (`YearlyBarChart`)：12 個月月均走勢與年度總減重成果（如 `減重 ↓ 5.0 kg`）。
- [x] **雙向備份與資料相容**：備份 Payload 升級為 v2，體重與腰圍資料與飲食明細一同備份與安全還原。

---

### 3. 第三方社交登入與雲端同步 (方案 B) — ✅ 已驗收完成

* **規劃書**：[`docs/plans/completed/SYNC_OAUTH_IMPLEMENTATION_PLAN.md`](plans/completed/SYNC_OAUTH_IMPLEMENTATION_PLAN.md)
* **核心防線與交付成果**：
  - [x] **零會員關聯表（Zero-RDBMS）**：以 `calo:sync:user:{provider}_{uid}` 為唯一 Key，直接存放 `lz-string` 高壓縮 Base64 Payload。
  - [x] **長效免登入體驗**：JWT Rolling Session 設定 365 天有效期，每天使用自動順延。
  - [x] **多裝置並存**：電腦與手機各自持有獨立 Token，絕不互踢。
  - [x] **操作防抖合併**：打字零請求；明確操作後 2 秒防抖送出；切回桌面即時 Flush。
  - [x] **資料自主權**：點擊「永久刪除雲端資料」時銷毀 Upstash Key 並登出，本機 IndexedDB 紀錄安然保留，退回純離線單機模式。
  - [x] **雙管道登入驗收**：Google OAuth 2.0 與 LINE Login 完成全鏈路驗收。

---

### 4. 智慧餐別時段聯動與食物即時補全 (Smart Meal Tags & Autocomplete) — ✅ 已驗收完成

* **規劃書**：[`docs/plans/completed/MEAL_TAGS_AUTOCOMPLETE_PLAN.md`](plans/completed/MEAL_TAGS_AUTOCOMPLETE_PLAN.md)
* **核心防線與交付成果**：
  - [x] **時段自動預設切換**：`MealSegmentControl` 依當前鐘點自動預選早/午/晚/點心，44px 觸控面積與 Apple-design-analysis 等寬佈局。
  - [x] **餐別獨立標籤池**：`QuickChips` 依餐別過濾 Top 8~10 高頻食物，早餐再也不會被昨晚宵夜洗掉。
  - [x] **食物名稱 1 鍵聯想 (Autocomplete)**：輸入 $\ge 1$ 個字元浮現歷史候選，點擊自動帶入數值並將焦點移至熱量框。
  - [x] **50 項歷史分類抽屜 (FoodLibraryDrawer)**：底部滑出抽屜，支援即時搜尋與全日/早/午/晚/點心 5 大分頁。
  - [x] **明細單一流水帳與餐別徽章**：維持 100dvh 單頁時間倒序，每筆紀錄前綴極簡 `[早餐]`、`[午餐]` 徽章。
  - [x] **向下完全相容**：`CaloEntry.mealType` 為可選欄位，歷史舊資料動態透過時間戳推導，備份還原與同步零破壞。

---

### 5. 常用標籤隱藏管理 (Tag Management) — ✅ 已驗收完成

* **規劃書**：
  - 標籤隱藏管理：[`docs/plans/completed/TAG_MANAGEMENT_DELETION_PLAN.md`](plans/completed/TAG_MANAGEMENT_DELETION_PLAN.md)
  - 運動標記日（歷史封存）：[`docs/plans/history/WORKOUT_DAY_MARKING_PLAN.md`](plans/history/WORKOUT_DAY_MARKING_PLAN.md)
* **核心防線與交付成果**：
  - [x] **標籤手動隱藏與黑名單管理**：常用標籤抽屜支援管理模式與一鍵隱藏排除錯字／過期推薦食物，保留歷史飲食統計並向下相容 JSON 備份與雲端 LWW 同步。

---

## 🚫 非目標與邊界守則 (Out of Scope / Non-Goals)

為防止專案再次落入過度工程陷阱，以下功能目前**堅決不予實作**：
* ❌ **每日飲水追蹤打卡**：高頻計數器機制會破壞飲食速記心智模型與 100dvh 排版。
* ❌ **自建 Email + 密碼帳號體系**：杜絕維護雜湊密碼庫、防撞庫與「忘記密碼發信鏈路」的資安與維護負擔。
* ❌ **自建 /admin 前端管理後台**：堅守 Local-First 極致隱私與 Zero-UI 哲學，不收集或呈現用戶 PII（Email、頭像），改以 Upstash 官方 Data Browser 與 Discord Webhook 即時推播運營（詳見 [ADR 決策紀錄](execution-records/decisions/2026-10-02_rejection-of-admin-console-in-favor-of-discord-webhook.md)）。
* ❌ **碳水 / 脂肪 / 微量元素拆解**：維持熱量與蛋白質雙指標，避免回到臃腫記帳地獄。
* ❌ **傳統 SQL 關聯資料庫**：禁止引入 PostgreSQL、Prisma、Supabase 等重型關聯庫，堅守 Serverless Redis 極致輕量。
* ❌ **平板雙欄與桌機全螢幕寬版排版**：維持行動優先 (Mobile-First) 置中 App-Shell (`max-w-md`)，桌機與平板統一以優雅的置中容器呈現，杜絕無意義拉伸、雙滾動條與破壞 3 秒速記心智模型（詳見 [ADR 決策紀錄](execution-records/decisions/2026-09-20_rejection-of-tablet-and-desktop-wide-layout.md)）。


---

## 🌐 上線與 SEO 備忘 (SEO & Analytics)

1. **Google Search Console (GSC)**：
   - [x] 前往 `app/robots.ts` 切換為 `allow: "/"`，並將 `app/layout.tsx` 的 `robots` 設為 `index: true, follow: true`。
   - [x] 解除 `app/privacy/page.tsx` 第 7 條之 GSC 診斷條款註解。
   - [x] 透過靜態 HTML 檔 (`public/google8faa3f590ebe28ae.html`) 完成 GSC 網域權限驗證。
   - [x] 在 Google Cloud Console OAuth 同意畫面填入 `/terms` (`https://你的網域/terms`) 與 `/privacy` (`https://你的網域/privacy`) 的完整公開 URL（Google 稽核必填）。
   - [x] 建立 openGraph 社群分享展示圖架構（`summary_large_image`，待放入 `public/og-image.png`）。
   - [x] 擴充全域 `WebApplication` 結構化資料 (JSON-LD) 與各子頁 (`/trend`, `/privacy`, `/terms`) `BreadcrumbList` 麵包屑導航。
   - [x] 配置 OAuth 第三方跳轉連線 `dns-prefetch` (`accounts.google.com`, `access.line.me`)。
2. **Vercel Web Analytics**：
   - 開箱即用，已於 `package.json` 引入 `@vercel/analytics`，完全相容無 Cookie 匿名統計規範。