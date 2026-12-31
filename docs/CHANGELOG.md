# CaloLite 功能盤點日誌 (Changelog & Current Features)

本文件完整記錄 CaloLite 目前已就緒交付之所有功能與架構特性，作為評估、規劃與追蹤歷史版本交付足跡之核心依據。

---

## 交付階段與版本總覽 (Milestone Matrix)

```mermaid
graph TD
    A["CaloLite 產品演進"] --> B["第一階段: 基礎與核心體驗"]
    A --> C["第二階段: 科學試算與營養速記"]
    A --> D["第三階段: 多維度宏觀趨勢分析"]
    A --> E["第四階段: 第三方社交登入與雲端同步"]
    A --> F["第五階段: 智慧餐別時段聯動與即時補全"]
    A --> G["第六階段: 雲端同步註冊名額限制與 Discord 運營"]

    B --> B1["P0 生命線: 速記與本機存儲"]
    B --> B2["P1 體驗核心: 進度條與目標設定"]
    B --> B3["P2 功能擴充: 歷史日期與 JSON 備份"]
    B --> B4["架構體驗: 100dvh App-Shell 與 Cal.com 美學"]
    B --> B5["計畫 1: PWA 離線安裝與全套圖標"]
    B --> B6["計畫 2: 常用食物快捷標籤 Quick Chips"]
    B --> B7["計畫 3: 近 7 日熱量微型趨勢圖 Micro Trend"]

    C --> C1["P1: TDEE / BMR 科學試算助手"]
    C --> C2["P2: 蛋白質可選填速記與雙指標聯動"]
    C --> C3["P3: 7 日熱量赤字與成果心理激勵"]

    D --> D1["週/月/年 Cal.com nav-pill-group 膠囊導航"]
    D --> D2["月度 28~31 天自適應條形圖 (週末淡槽/每5日刻度)"]
    D --> D3["年度 12 個月月均柱狀圖 (點選下鑽月視圖)"]
    D --> D4["四大成果指標卡動態聚合聯動"]

    E --> E1["Google 與 LINE 雙身分驗證"]
    E --> E2["Upstash Redis Zero-RDBMS 輕量同步"]
    E --> E3["365 天長效滾動 JWT 與多裝置不互踢"]
    E --> E4["2 秒操作防抖與離場強制 Flush"]
    E --> E5["資料自主權: 永久銷毀雲端資料保留本機"]

    F --> F1["三餐別時段自動推導與切換膠囊"]
    F --> F2["食物名稱即時歷史聯想下拉 Autocomplete"]
    F --> F3["50 項歷史分類常用標籤庫抽屜 Drawer"]
    F --> F4["明細清單流水帳微型餐別徽章"]

    A --> H["第七階段: Design System v2、深色模式與全站 SEO"]
    H --> H1["WCAG 2.2 AA 雙層語意色階與 OLED 深色模式"]
    H --> H2["QuickChips 一鍵直記 (+)、行內編輯與 5 秒刪除 Undo"]
    H --> H3["全站零抖動 (Zero-Jitter) 鎖框與 GPU 動效重構"]
    H --> H4["技術 SEO 靜態化、/tdee/ 著陸頁與 React 19 ViewTransition"]
    H --> H5["全站彈窗 Portal 隔離與第三方登入防卡死復原"]
```

---

## 最新交付記錄

### 2026-12-31｜Design System v2、OLED 深色模式、核心操作升級與全站 SEO — ✅ 已完成驗收

#### 1. 視覺系統與 OLED 深色模式 (`docs/DESIGN.md` v2.0)
- [x] **WCAG 2.2 AA 實測合規色階**：拆分文字可讀色（`--color-success` / `--color-danger` / `--color-warning`）與圖形填色（`*-fill`），31 組淺／深色對比度全數達標（文字 ≥ 4.5:1、表單邊界與焦點環 ≥ 3:1）。
- [x] **完整深色模式與防閃爍**：新增 `ThemeProvider`（系統／淺色／深色三段切換，持久化 `calo_theme`）、`<head>` 防白屏腳本（Anti-FOUC）、Flatpickr 深色日曆覆寫，全站 `bg-white` 與 `border-black` 歸零並全面語意化。
- [x] **GPU 動效與無障礙**：移除 20 處無效動畫 class 與 44 處 `transition-all`，改為 GPU `@keyframes` 與 `scaleX` 進度條；根層導入 `<MotionConfig reducedMotion="user">`，升級 `motion` 至 `15.0.4`；恢復全站 `:focus-visible` 焦點環、Modal `overscroll-contain` 與 SVG 圖表鍵盤操作。

#### 2. 核心 3 秒速記體驗與零抖動（Zero-Jitter）升級
- [x] **QuickChips 一鍵直記 (`+`) 與冷啟動範例**：保留點擊標籤帶入表單，右側新增微型 `+` 鍵一鍵直接記錄；無歷史紀錄時自動提供依餐別切換之台灣常見外食範例標籤。
- [x] **紀錄防誤刪與彈性編輯**：刪除飲食提供 5 秒 Undo 復原 Toast；每筆紀錄新增「行內編輯（修改餐別／名稱／熱量／蛋白質）」與「`+1` 再記一筆」快捷鍵。
- [x] **全站零抖動鎖框**：鎖定每日目標編輯列 (`h-8`)、體態速記列 (`h-9`)、QuickChips (`h-14`)、趨勢成果卡 (`min-h-29`) 與分頁等寬按鈕；加入 `scrollbar-gutter: stable` 消除桌機捲軸橫移；空紀錄區塊自動撐滿剩餘高度。
- [x] **區網開發與 IDB 載入防護**：`next.config.ts` 開發環境自動允許本機區網 IPv4；`CaloProvider` 加入 2.5 秒安全超時防呆。

#### 3. 全站技術 SEO、靜態預渲染與原生轉場
- [x] **技術 SEO 全面修正**：移除 `robots.ts` 對 `/_next/` 的封鎖；統一 `trailingSlash: true` 於 Canonical、Sitemap、OpenGraph 與 BreadcrumbList；壓縮社群分享圖為 `public/og-image.jpg`（`87.5 KB`，減重 91%）；子頁補齊完整 OG/Twitter 與獨立語意 `<h1>`。
- [x] **全站公開路由靜態化 (`○ Static`)**：移除 `RootLayout` 阻塞式 `await auth()`；首頁拆為 Server Component + `HomeClient`，並將 `WebApplication` + `FAQPage` JSON-LD 移至首頁搭配可見 `<details>` 常見問題區塊。
- [x] **獨立 `/tdee/` 計算機 SEO 著陸頁**：建立靜態預渲染的 `/tdee/` 頁面（含互動計算機、一鍵套用導回首頁、公式／PAL 係數對照表、可見 FAQ 與三合一 JSON-LD），並串聯 Sitemap 與 Footer 內連。
- [x] **趨勢頁 URL 狀態同步與跨頁 View Transition**：`/trend/` 支援 `?mode=...&date=...` 查詢參數與瀏覽器返回鍵 (`popstate`)；各頁導入原生 React 19 `<ViewTransition>` 方向性微過渡並支援 `prefers-reduced-motion`。

#### 4. 全站彈窗 Portal 架構與第三方登入防卡死修復
- [x] **全站彈窗統一 Portal 至 `document.body`**：移除 `<Header>` / `<Footer>` 上會建立 `fixed` containing block 的 `view-transition-name`，並將 `SettingsModal`、`LoginDialog`、`ConfirmDialog`、`FoodLibraryDrawer`、`AuthErrorToast` 與 `WaistGuideModal` 統一以 `createPortal(..., document.body)` 掛載，解決彈窗被標頭裁切與層級異常問題；同步修正 `SettingsModal` Hooks 宣告順序與 `AuthErrorToast` 清網址後自毀問題。
- [x] **LINE / Google 登入防卡死復原機制 (`LoginDialog`)**：新增 `window.focus`、`document.visibilitychange`、`pageshow` (`bfcache`) 自動解鎖監聽，以及彈窗開關／取消勾選條款／`Esc` 關閉／「取消等待，改用其他登入方式」按鈕與 8 秒安全超時保底；搭配 `signIn(..., { redirect: false })` + `attemptIdRef` 防止晚到回應劫持頁面，徹底解決關閉外部 LINE 分頁返回後永久卡在「連線驗證中…」的問題。

---

## 詳細交付清單

### 1. P0 (生命線功能) — ✅ 已完成驗收
- [x] **雙欄極簡輸入**：提供食物名稱與熱量數值 (kcal) 欄位，支援 Enter 鍵快速送出。
- [x] **原生 HTML5 表單驗證與防呆邊界**：強制必填，數值設定 `min="1"`、`max="10000"` 與整數 `step="1"`（蛋白質 `max="500"`），防止非法空白、負數或手殘誤按連擊 0 破壞趨勢圖比例。
- [x] **今日清單流水帳展示**：即時以時間降序呈現當日記錄之食物與卡路里數值。
- [x] **單筆紀錄刪除**：提供一鍵刪除指定紀錄，同步自動扣減當日熱量。
- [x] **IndexedDB 非同步儲存**：透過 `idb-keyval` 將所有飲食紀錄保存於瀏覽器本機，重新整理頁面資料絕不遺失。
- [x] **Mount Guard 骨架屏守衛**：透過客戶端 `hasMounted` 狀態延遲載入資料庫，徹底杜絕 Next.js SSR 水合不一致 (Hydration Mismatch) 警告。

### 2. P1 (體驗核心功能) — ✅ 已完成驗收
- [x] **總攝取熱量大字體呈現**：醒目展示已攝取卡路里總額，採用 Inter 負字距排印 (`tracking-tight`)。
- [x] **每日目標熱量設定**：預設 2000 kcal，支援行內直接點擊切換為微型表單即時修改，並持久化保存至 IndexedDB。
- [x] **可視化進度條**：進度條寬度隨已攝取熱量動態延伸，上限平滑約束為 100%。
- [x] **健康與超標雙色反饋**：未超標時呈現健康綠色 (`bg-success` / `#10b981`)，超標時自動轉為警戒紅色 (`bg-danger`) 並明確標示超標額度。
- [x] **全域游標與無障礙互動**：全域按鈕與連結統一配置 `cursor: pointer`，禁用狀態呈現 `cursor: not-allowed`。

### 3. P2 (功能擴充) — ✅ 已完成驗收
- [x] **Flatpickr 歷史日期導航器**：
  - 封裝純 JS 核心 `hooks/useFlatpickr.ts`，原生相容 React 19。
  - 啟用 `mode: "range"`，支援「同一天連點兩下」進行單日查詢，或依序點擊「起訖日」進行區間累計查詢。
  - 支援繁體中文語系 (`MandarinTraditional`)，設置 `maxDate: "today"` 禁止挑選未來日期。
  - 於日曆浮層底部動態掛載提示 Footer，釋放主頁面空間。
- [x] **前一天 / 後一天快捷操作**：一鍵快速回溯或前進，若已是當日則自動禁用後一天按鈕。
- [x] **一鍵「重置 / 今日」按鈕**：無論目前查詢哪一歷史區間，一鍵清除條件並返回今日。
- [x] **全量資料相容架構**：儲存模型由單日升級為全量儲存 (`calo_lite_all_entries`)，初次載入自動平滑遷移舊資料。
- [x] **一鍵 JSON 備份匯出**：打包所有歷史飲食紀錄與目標設定為 `calo-lite-backup-YYYYMMDD.json` 供使用者下載。
- [x] **資料防禦檢驗還原**：支援上傳本機備份檔，內建嚴格 JSON 欄位型別檢驗與邊界保護，杜絕惡意格式損毀。

### 4. 佈局架構與 App-Shell 體驗 — ✅ 已完成驗收
- [x] **全域原生 React Context (`CaloProvider`)**：
  - 零第三方狀態庫（恪守禁止 Redux/Zustand 之防線）。
  - 將 IndexedDB 資料流與操作集中管理，全站任何頁面與元件皆可透過 `useCalo()` 調用。
- [x] **全站根佈局分離 (`Header` / `Footer`)**：提升至 `app/layout.tsx`，達成跨頁面統一風格。
- [x] **App-Shell 100dvh 視窗高度鎖定**：
  - 外層配置 `h-dvh max-h-dvh overflow-hidden`，徹底杜絕外層整頁滾軸。
  - 頂部 Header 與底部 Footer 標註 `shrink-0`，永遠穩固貼在螢幕最頂端與最底端。
- [x] **清單自適應內部獨立垂直滾軸**：
  - 飲食紀錄清單佔滿剩餘高度 (`flex-1 min-h-0`)，內部列表獨立滾動 (`overflow-y-auto`)。
  - 頁面結構始終緊湊，Footer 絕不被推擠出螢幕。
- [x] **齒輪設定彈窗 (`SettingsModal`)**：將備份匯出與還原收納於右上角齒輪彈窗，徹底釋放主畫面。
- [x] **獨立 `/privacy` 隱私權政策頁**：宣示本機優先、零遠端資料庫、零數據傳輸之隱私承諾，支援新分頁開啟。
- [x] **虛擬鍵盤彈出 (Virtual Keyboard Resizing) 優化**：依 Next.js 16 官方規範於 `app/layout.tsx` 導出 `viewport` 物件，配置 `interactiveWidget: "resizes-content"`。
- [x] **iOS 底部動態橫條避讓 (Safe Area Insets)**：啟用 `viewportFit: "cover"` 並於外層與 Footer 整合 `env(safe-area-inset-bottom)`。

### 5. Cal.com 現代 SaaS 設計美學 — ✅ 已完成驗收
- [x] **`button-icon-circular` 規範**：Header 右上角齒輪重構為 36 × 36px 完美正圓 (`rounded-full`)、1px 細線框 (`border border-border`) 與細描邊向量圖示 (`stroke-[1.8]`)。
- [x] **嚴格圓角階梯 (Border Radius Scale)**：
  - 圖示按鈕：`rounded-full` (9999px)
  - 卡片容器：`rounded-xl` (12px)
  - 表單控制項：`rounded-lg` (8px)
- [x] **Cal.com Primary CTA**：主按鈕曜石黑底白字，搭配按壓收縮微互動 (`active:scale-[0.99]`)。
- [x] **Inter 負字距幾何排印**：標題與數字採用 `-0.03em` 負字距 (`tracking-tight`) 與 `font-semibold` (600)，洗鍊俐落。
- [x] **柔和現代微陰影 (Soft Elevation)**：全面採用 `shadow-[0_1px_2px_rgba(0,0,0,0.04)]` 與 `shadow-2xs`。

### 6. 計畫 1：PWA 封裝與品牌視覺識別 — ✅ 已完成驗收
- [x] **Web App Manifest 規範實作 (`app/manifest.ts`)**：宣告 `display: "standalone"` 達成獨立無網址列原生體驗、配置曜石黑主題背景色 (`#09090b`)，定義標準 192x192 與 512x512 圖示。
- [x] **全套 PWA 規格圖標資產**：實作 180×180 `apple-touch-icon.png`、192×192 `icon-192.png`、512×512 `icon-512.png` 與幾何向量 `logo.svg`。
- [x] **全域 Favicon 與 Apple Touch Icon 自動關聯 (`app/layout.tsx`)**：透過 `metadata.icons` 綁定無損向量 Tab 圖示與 iOS 桌面專用圖示。
- [x] **Header 品牌標頭 Logo 整合 (`Header.tsx`)**：標題左側置入 32×32px 圓角曜石黑幾何火苗 Logo，支援懸停微縮放互動。

### 7. 計畫 2：常用食物快捷標籤 (Quick Chips) — ✅ 已完成驗收
- [x] **純前端即時計算與動態輪替**：結合歷史飲食紀錄與近 14 天記錄 2.5 倍時間衰減加權演算，自動萃取推薦度最高前 10 項食物，避免舊食物霸佔版面，無資料時平滑隱藏。
- [x] **1 秒一鍵帶入**：點擊快捷膠囊直接將「名稱」、「熱量」與「蛋白質」自動填入表單，極速簡化重複記錄負擔。
- [x] **橫向無滾動條滑動與桌面拖曳支援**：採用全域 `no-scrollbar` 工具類別，搭配 `useDragScroll` 支援桌面端滑鼠左鍵拖曳與滾輪水平滑動，具備 >5px 位移防誤填防護。

### 8. 計畫 3：近 7 日熱量微型趨勢圖 (Micro Trend) — ✅ 已完成驗收
- [x] **獨立專屬路由 (`/trend`)**：開闢專用趨勢子頁面，完全不擠壓首頁核心速記之 100dvh 空間。
- [x] **純 HTML/SVG 輕量圖表**：零外部大型圖表庫依賴，以原生 SVG/CSS 呈現 7 日熱量長條圖與目標虛線。
- [x] **綜合統計指標**：提供「日均攝取」、「達標天數」與「累計差額」三大數據總覽。
- [x] **單日明細即時聯動**：點擊長條圖各柱狀切換該日餐點清單，清楚掌握歷史攝取軌跡。

---

### 9. 第二階段 P1：設定彈窗整合 TDEE / BMR 試算小助手 — ✅ 已完成驗收
- [x] **科學公式演算模組 (`lib/tdee.ts`)**：
  - 嚴格實作 Mifflin-St Jeor 公式計算 BMR（男/女基準常數）。
  - 結合 PAL 身體活動強度係數（1.2 ~ 1.725）推導 TDEE。
  - 提供維持體重與高效減脂建議熱量 (TDEE × 0.8，保底不低於 BMR)，並依活動係數計算國健署標準蛋白質攝取範圍。
- [x] **設定彈窗手風琴折疊整合 (`SettingsModal.tsx` / `TdeeCalculator.tsx`)**：
  - 整合於右上角齒輪設定中，維持單頁簡約美學。
  - 首次展開內嵌「使用前須知與健康免責聲明」授權同意卡片（`calo_tdee_disclaimer_accepted`），兼顧法律保護與無彈窗疊加體驗。
  - 支援輸入性別、年齡、身高、體重與活動程度。
- [x] **個人化資料本機持久化**：
  - 試算參數保存於 IndexedDB (`calo_lite_user_profile`)，再次開啟自動預填。
  - JSON 一鍵備份與還原機制全面支援 `userProfile` 欄位同步備份。
- [x] **一鍵套用熱量目標**：點擊「套用」即時更新首頁進度條與剩餘額度，無需重新整理頁面。

### 10. 第二階段 P2：蛋白質 (g) 可選填速記與雙指標聯動 — ✅ 已完成驗收
- [x] **資料模型平滑向下相容**：
  - `CaloEntry` 介面擴充 `protein?: number`，留空或未輸入時儲存為 `undefined`，完全相容舊紀錄。
- [x] **對稱雙數值 + 全寬按鈕輸入佈局**：
  - 第一排食物名稱（全寬）→ 常用快捷標籤 → 第二排熱量 (50%) 與蛋白質 (50%) 左右對稱並排 → 第三排全寬「記錄」黑底按鈕。
  - 總垂直排數與高度零增加，窄螢幕呼吸感充裕不擠壓。
- [x] **3 秒極速速記鍵盤手感**：
  - 食物名稱按 Enter 自動跳轉至「熱量輸入框」。
  - 熱量輸入框按 Enter **直接送出表單**（維持原有直覺手感）；Tab/點擊至蛋白質欄位按 Enter 亦能直接送出。
- [x] **頂部進度卡片雙指標聯動**：
  - 卡片底部以微型文字標註「今日蛋白：XX g」。
  - 若已試算過 TDEE，自動同步附帶目標建議（如「建議 88~104 g」）。
- [x] **常用速選標籤智慧帶入**：
  - 標籤外觀維持純粹（名稱 + 熱量），點擊時若該食物歷史曾記錄蛋白質，自動一併帶入表單。
- [x] **清單明細微型標籤**：
  - 首頁與 7 日趨勢流水帳在蛋白質數值大於 0 時，於熱量下方標註微型 `P: XXg`；留空或 0 則不顯示。
- [x] **備份還原相容性防護**：
  - JSON 匯出支援 `protein`，匯入還原邏輯加入型別與非負數值檢驗，舊版無蛋白質 JSON 亦能正常還原。

### 11. 第二階段 P3：近 7 日熱量赤字與成果心理激勵 — ✅ 已完成驗收
- [x] **近 7 日滾動視角與 Cal.com 極簡美學架構 (`TrendSummaryCard.tsx`)**：
  - 以「近 7 日動態滾動」取代易混淆之日曆週，無論何時進入皆平滑計算過去 7 天成果。
  - 依照 Cal.com 設計規範優化卡片呼吸感：外層內距微調至 `p-3.5`，移除多餘嵌套灰框，大幅降低垂直壓迫感。
  - Hero 數據採用大字體排印（`text-2xl font-mono`）搭配右側行內體脂成果膠囊。
  - 3 欄指標維持 2 行基線嚴格對齊，蛋白質目標建議直接行內置於標籤後方（`日均蛋白 (XX~XXg)`），徹底消除多行折行與高度不一致。
- [x] **單日明細去重與雙指標合計 (`app/trend/page.tsx`)**：
  - 移除「今日明細 [今日]」之重複詞彙，清爽呈現「今日飲食明細」或「日期 明細」。
  - 單日明細標頭「合計」同步納入當日累計蛋白質克數（`XXX kcal · P: XXg`），實現全頁面雙指標連貫。
- [x] **體脂代謝推估數學模型**：
  - 嚴格僅統計有實際進食記錄之活躍天數（`targetActiveTotal - totalActiveCalories`），防禦無紀錄日被誤判為 0 卡斷食。
  - 依據運動營養學 `7700 kcal ≈ 1kg 體脂` 精準換算代謝克數，統一以 `kg` 保留兩位小數（如 `代謝約 0.19 kg 體脂`；未達 0.01 kg 則標註 `< 0.01 kg`）。
- [x] **正向心理學與行為營養學文案機制**：
  - 處於熱量赤字時：標註綠色缺口徽章並給予體脂代謝成果讚許。
  - 處於熱量盈餘時：**堅決不換算增脂恐嚇**（杜絕破罐子破摔挫敗感），採行為營養學雙階梯回饋（日均盈餘 ≤ 300 kcal 給予日常活動自然平復之正向寬容；日均 > 300 kcal 則引導優先補充原型蛋白質與高纖蔬菜、堅決反對極端絕食補償）。
- [x] **冷啟動階梯激勵機制**：
  - 0 天：提示溫和起步引導，杜絕除以 0 或異常推估。
  - 1 ~ 2 天：標註已記錄天數，給予前期起步激勵。
  - 3 天以上：解鎖完整體脂代謝分析與每週動態成果總結。
- [x] **蛋白質雙指標無縫對照 (整合 P2)**：
  - 正確累算近 7 日活躍日之日均蛋白質克數，若使用者設定過 TDEE，自動同步附帶建議攝取範圍對照。
- [x] **明定非目標防線 (Out of Scope)**：
  - 堅決不實作手機窄螢幕體驗極差之「月趨勢 30 日圖表」，零引入大型圖表庫，保持純 SVG/HTML 極簡體系。

### 12. 程式碼品質與 React 19 Lint 規範修正 — ✅ 已完成
- [x] **Trend 頁面 `useMemo` 行內表達式修復 (`app/trend/page.tsx`)**：
  - 將傳入 `useMemo` 之靜態函式識別字重構為行內箭頭函式表達式，完全相容 React Compiler 與 `react-hooks/use-memo` 靜態檢驗。
- [x] **TDEE 試算器狀態同步效能修復 (`components/tdee-calculator.tsx`)**：
  - 徹底移除 `useEffect` 同步內部表單狀態之 Anti-pattern，轉採 React 官方推薦之 Render 階段比對更新模式（`Adjusting state during rendering`），徹底杜絕 Cascading Renders。

### 13. 隱私權條款更新：Vercel Analytics 合規規範整合 — ✅ 已完成
- [x] **隱私規範透明化 (`app/privacy/page.tsx`)**：
  - 更新條款 2「匿名造訪人次統計」，完整列明 Vercel Web Analytics 4 大官方隱私原則（完全無第三方 Cookie、不記錄 IP/個人身份、24 小時自動捨棄、遵循歐盟 GDPR 標準）。
  - 新增 `Vercel Analytics` 語意標籤與官方政策查閱外部連結 (`ExternalLink`)，維持 Cal.com 近單色 (Near-monochrome) 極簡設計風格。

---

### 14. 多維度熱量趨勢（週 / 月 / 年）與雙向下鑽 (Drill-down) — ✅ 已完成交付
- [x] **Cal.com 經典 `nav-pill-group` 膠囊導航 (`components/trend/trend-nav-pills.tsx`)**：
  - 實作 `{rounded.pill}` (9999px) 膠囊切換器：`週趨勢 (7D)` · `月趨勢 (Month)` · `年趨勢 (Year)`。
  - 右側配置 36x36px 正圓翻頁箭頭按鈕（`button-icon-circular`），具備 `active:scale-95` 微縮放動畫與最新週期邊界禁用保護。
  - 提供「回到當期 (Today)」快速重置按鈕。
- [x] **月度連續條形圖 (`components/trend/monthly-bar-chart.tsx`)**：
  - 純原生 SVG 自適應排布當月 28~31 根每日細柱（5~7px），整齊俐落。
  - 繪製週末（週六/週日）淡灰色背景槽（`text-muted/15`），直觀感知工作日與休假日飲食作息差異。
  - 具備目標虛線基準線、每 5 天刻度標籤與選取日黑底高亮。
- [x] **年度月均熱量柱狀圖 (`components/trend/yearly-bar-chart.tsx`)**：
  - 繪製 12 個月份的月均攝取熱量對比圖，當前月份黑底高亮。
  - 柱頂標示月均數值，底部提示操作。
- [x] **雙向下鑽互動機制 (Drill-down)**：
  - 在年視圖點擊任一月份柱體 $\rightarrow$ 自動下鑽切換至該月份之「月視圖」。
  - 在月視圖點擊任一天柱體 $\rightarrow$ 自動錨定該日，下方飲食明細清單即時響應切換。
- [x] **動態統計成果指標卡聯動 (`components/trend-summary-card.tsx`)**：
  - 日均熱量、總赤字/盈餘、日均蛋白質與達標率隨選取維度動態重新聚合。
  - 年視圖動態展示「年度達標率」百分比（例如 `24/30 天 (80%)`）。
- [x] **高擴展資料聚合演算法 (`lib/trend-aggregator.ts`)**：
  - 抽離純數學計算函式：`aggregateWeeklyTrend`、`aggregateMonthlyTrend`、`aggregateYearlyTrend`。
  - 完全相容 React 19 與 React Compiler 嚴格純淨性（Purity & Immutability）規範。

---

### 15. 第三階段：身體數據追蹤擴充 (Body Metrics Tracking) — ✅ 已完成驗收
- [x] **純 TypeScript 資料模型與邊界檢驗 (`lib/body-metrics.ts`)**：
  - 嚴格遵守 `.kiro/steering/frontend.md` 禁 Zod / React Hook Form 規範，以原生 TypeScript 與原生 HTML5 約束實現。
  - 定義 `BodyMetricEntry`（每日至多 1 筆，以 `metric_YYYY-MM-DD` 為主鍵，支援 LWW 合併與軟刪除）。
  - 提供 7 日連續取樣、週變化率 (Δ) 與週均值計算工具。
- [x] **全域狀態與 IndexedDB 擴充 (`components/providers/calo-provider.tsx`)**：
  - 新增 `calo_lite_body_metrics` 與 `calo_lite_body_metrics_settings` 鍵值。
  - 支援 `saveDailyMetric`、`deleteDailyMetric`、`updateMetricSettings`。
  - 備份 Payload 升級至 v2，完整相容舊版無身體指標之備份還原。
- [x] **設定彈窗開關手風琴 (`components/settings-modal.tsx`)**：
  - 新增「身體指標追蹤」手風琴區塊，提供 Cal.com 極簡高對比 Toggle 開關（體重追蹤、腰圍追蹤）。
  - 提供選填目標體重配置。
- [x] **每日 1 次極簡速記框 (`components/body-metrics/metric-quick-input.tsx`)**：
  - 嚴格遵守 100dvh App-Shell 原則，未啟用時主畫面零干擾不渲染。
  - 當日已記錄時呈現極簡幾何膠囊徽章，點擊鉛筆圖示即時展開修改。
  - 支援 Enter 鍵 5 秒內極速送出並提供微互動視覺反饋。
- [x] **Cal.com Nav-pill-group 趨勢圖切換 (`components/micro-trend.tsx` & `components/body-metrics/metric-trend-chart.tsx`)**：
  - 頂部無縫切換 `[熱量赤字] | [體重走勢] | [腰圍變化]` 膠囊選項。
  - 體重/腰圍圖表採 0 KB 外部依賴純原生 SVG 幾何折線與目標線繪製，兩圖尺寸嚴格對齊 320x120，切換零閃爍、零高度跳動破版。
- [x] **趨勢頁選取日聯動徽章 (`app/trend/page.tsx`)**：
  - 點擊趨勢圖任一日，該日飲食明細自動顯示對應的體重與腰圍膠囊。
- [x] **體態速記與首頁排版深度打磨 (Grill-me UX Refinement)**：
  - **未填項目淺色引導膠囊 (`metric-quick-input.tsx`)**：當啟用體重與腰圍但僅記錄其中一項時，並列展示淺色引導膠囊（如 `[+ 體重]`），點擊直接切入編輯並自動聚焦。
  - **前綴標籤對齊 (`metric-quick-input.tsx`)**：左側增加「今日體態：」微型標題，對齊首頁其他卡片視覺階層。
  - **Toggle 開關高對比重構 (`settings-modal.tsx`)**：開關軌道增設 `border border-border` 與階梯灰底，關閉時輪廓立體，開啟時曜石黑，徹底解決與淺色卡片底色融為一體的問題。
  - **體重走勢頂部指標純化 (`metric-trend-chart.tsx`)**：移除易受冷啟動誤導的「週均體重」與希臘符號 `Δ`，改為大眾直觀的箭頭（`↓ 0.5 kg` / `↑ 0.3 kg`）及「距目標 X kg」心理錨點提示，首頁「7 日趨勢」維持成熟精簡命名。
  - **蛋白質排版頂部總覽整合 (`calorie-progress.tsx`)**：將「蛋白」整合至頂部今日已攝取大字旁（`0 kcal · 蛋白 0g`），進度條下方回歸純粹熱量指標（`進度 0%` 與 `目標: 2000 kcal 修改`），徹底杜絕修改目標時的語意認知混淆。
  - **三種趨勢圖高度一致化重構 (`micro-trend.tsx` & `metric-trend-chart.tsx`)**：
    - 將 7 日日期按鈕列提升為全局共用（位處卡片最底部），三個 Tab 互動一致且代碼 DRY。
    - 統一長條圖與折線圖之 SVG viewBox 為 `320 x 120`，折線圖移除內部重複之 SVG 日期文字。
    - 頂部設置嚴格固定高度 (`h-5`) 之數據摘要列，切換時外框總實體 DOM 高度 100% 相同，徹底消除 Tab 切換時之視覺抖動。
  - **全維度體態走勢擴充（月與年維度）(`monthly-bar-chart.tsx` & `yearly-bar-chart.tsx`)**：
    - **月度趨勢**：頂部整合 Segmented Tabs，支援切換「30 日體態純 SVG 平滑折線走勢」，頂部摘要計算當月淨減重/增減量（如 `↓ 1.2 kg`），並支援點擊單日連動下方體態膠囊。
    - **年度趨勢**：頂部整合三指標切換，支援 12 個月份的月均走勢圖，並高亮呈現**「年度總減重成果」**（例如：`年初 80kg → 最新 75kg · 年度減重 ↓ 5.0 kg`），精準滿足整年度長週期減脂回顧需求。
    - **年模式年份下拉選擇器 (`trend-nav-pills.tsx`)**：點擊年份標題展開無障礙年份選擇選單，支援 Escape 關閉與外部點擊監聽，並保留左右正圓箭頭翻年。
    - **嚴格遵守 UI/UX 權威規範**：全數使用語意化 Token、零 Hex 硬編碼、具備 6 大狀態完整性與 44px 觸控無障礙規範，維持 100% 零高度抖動。

---

### 16. 趨勢介面防沾黏空間階層疏解、一體化導航翻頁膠囊與風格 A 數字格式 — ✅ 已完成交付
- [x] **導航翻頁器一體化膠囊 (`components/trend/trend-nav-pills.tsx`)**：
  - 將原本獨立在外的左右翻頁按鈕（`<` / `>`）與「回到當期 (Today)」收攏並一體化整合進 `bg-surface-elevated` 灰色膠囊內。
  - 左側配置週/月/年維度切換，右側配置一體化前後週期翻頁器與重置按鈕，徹底消除了原本多個分離控制區塊分散不同層級所產生的視覺混亂感，形成極簡俐落的單一操作中樞。
- [x] **風格 A 俐落純數字日期格式與字寬防抖**：
  - 統一趨勢導航中央日期格式為純數字洗練風格，提升資訊密度與現代 SaaS 質感：
    - 週：`9/8 - 9/14`（跨年份時自動標註 `2026/9/8 - 9/14`）
    - 月：`2026 / 9`
    - 年：`2026`
  - 日期格式全面套用 `tabular-nums tracking-tight font-medium` 等寬數字樣式，徹底杜絕翻頁或切換週期時因字元寬度變動產生的版面抖動。
- [x] **8px 防沾黏空間律動 (Anti-sticking Spacing Rhythm) (`app/trend/page.tsx`)**：
  - 嚴格落實 Cal.com 與 `docs/DESIGN.md` 規範，全面疏解卡片內部各元素間距，消除沾黏視覺擁擠感：
    - 頂部導航膠囊外距與圖表卡片間隔加大 (`mb-4`)。
    - 卡片內部指標摘要區塊、圖表主體與底部輔助文字間嚴格維持 `>= 8px` (`gap-3` / `space-y-3` / `mt-3`) 呼吸空間。
    - 飲食明細清單各條目間距優化，消除緊鄰文字或按鈕邊界帶來的壓迫感。
- [x] **確立 `.kiro/steering/ui-ux.md` Steering 規範**：
  - 建立最高優先順序的 UI/UX Steering 規則，設置 `inclusion: always`。
  - 將 `docs/DESIGN.md` 的 Cal.com 近單色美學、8px 防沾黏間距律動、一體化膠囊分組、Zero CLS 外框固定規格納入協作底層約束，確保後續所有頁面與元件開發完全遵循。

---

## 藍圖現況：四階段全數圓滿交付 (Milestones Completed)

- 🎉 **第一階段 (P0 ~ P2、PWA、Quick Chips、Micro Trend)**：全量驗收完成。
- 🎉 **第二階段 (P1 TDEE 試算、P2 蛋白質速記、P3 近 7 日成果激勵)**：全量驗收完成。
- 🎉 **第三階段 (週/月/年多維度趨勢分析、雙向下鑽、每日體態數據追蹤、一體化膠囊與防沾黏排版)**：全量驗收完成。
- 🎉 **第四階段 (第三方社交登入 Google / LINE + Upstash Redis 雲端同步)**：全量驗收完成。
- 🌐 **搜尋引擎與上線就緒 (GSC 驗證、開放索引、全站 JSON-LD 麵包屑、OAuth 預解析、OG 架構)**：全量交付完成。
- 🛡️ **目前全站體系健全穩定，恪守 Local-First、Cal.com SaaS 美學、100dvh 與極簡速記之最高品質邊界。**

---

### 17. 第四階段：第三方社交登入 (Google / LINE) 與 Upstash Redis 雲端同步 — ✅ 已完成驗收
- [x] **雙身分驗證支援**：整合 Auth.js (NextAuth v5)，完整支援 Google OAuth 2.0 與 LINE Login，提供 365 天長效滾動 JWT Session，免密碼負擔。
- [x] **Zero-RDBMS 極簡雲端同步**：以 `calo:sync:user:{provider}_{uid}` 為唯一鍵，透過 Upstash Redis 儲存 `lz-string` 高壓縮 Base64 資料，零資料庫維護負擔。
- [x] **多裝置並存與操作防抖**：無狀態 Cookie 確保電腦與手機各自同步不互踢，本機操作 2 秒防抖合併送出與離場 Flush。
- [x] **資料自主權 (Data Ownership)**：支援「永久刪除雲端資料」，銷毀 Upstash Key 並登出，本機 IndexedDB 紀錄完整保留，平滑退回單機離線模式。
- [x] **合規登入 Dialog**：整合服務條款 (`/terms`) 與隱私權政策 (`/privacy`) 同意勾選框 (Opt-in，未勾選前禁用按鈕)。

---

### 18. 搜尋引擎公開索引、結構化資料與 SEO 強化 — ✅ 已完成交付
- [x] **正式公開爬蟲檢索 (`app/robots.ts`)**：從封閉模式切換為 `allow: "/"`，排除內部路徑 (`/api/`, `/_next/`)，配置 Sitemap 指向。
- [x] **GSC 權限驗證與診斷條款**：透過靜態 HTML 檔 (`public/google8faa3f590ebe28ae.html`) 完成 GSC 權限驗證，解開 `app/privacy/page.tsx` 第 7 條 GSC 診斷條款。
- [x] **全站 WebApplication 結構化資料 (`app/layout.tsx`)**：豐富 featureList、browserRequirements、inLanguage、screenshot 等 Schema.org 屬性。
- [x] **子頁面 BreadcrumbList 麵包屑導航**：於 `/trend`、`/privacy`、`/terms` 注入麵包屑 JSON-LD，提升 Google 搜尋結果路徑層級展現。
- [x] **OAuth 跳轉連線預解析 (DNS Prefetch)**：在 `<head>` 配置 `accounts.google.com` 與 `access.line.me` 預解析，加速登入跳轉。
- [x] **Open Graph 社群分享圖架構**：設定 `summary_large_image` 與 1200x630 大圖 metadata，預留 `public/og-image.png`。
- [x] **隱私權政策條款重構 (Privacy Information Hierarchy)**：重組為 7 大循序條款（本機儲存 $\rightarrow$ 雲端同步 $\rightarrow$ 匿名統計 $\rightarrow$ GSC 診斷 $\rightarrow$ 資料掌控權 $\rightarrow$ 第三方政策 $\rightarrow$ 聯絡管道），消除概念倒置並提供標準法務閱讀體驗。
- [x] **隱私合規補強與 UI 導覽語意優化**：對齊 Google OAuth `email` scope 宣告消除審核死角、增列 COPPA/GDPR 未成年人保護與政策修訂條款、載明功能性 Storage/Cookie 政策、承諾 GDPR 即時實體抹除；並將 `/privacy` 與 `/terms` 站內互連改為 `ChevronRight` 圖示，麵包屑全面套用 URL 斜線正規化防呆。
- [x] **服務條款 (Terms of Service) 雙向對齊與底線防護**：消除「頭像網址」矛盾（與隱私權政策一致聲明不索取頭像）、增加防刷惡意請求停權與清理雲端備份宣告、明確條款修訂即時生效機制，並載明中華民國法律為準據法與臺灣臺北地方法院為第一審管轄法院。
- [x] **政策修訂公告規範化**：修訂條款 7 政策更新說明為標準默示生效（自公布日起即時生效，繼續使用視為同意，不同意可停止使用並清除快取），避免不必要的首頁彈窗阻擋。

---

### 19. 身體指標體驗升級：標準腰圍測量指引彈窗 (WaistGuideModal) — ✅ 已完成交付
- [x] **獨立指引彈窗元件 (`WaistGuideModal`)**：建立醫療美學與 Cal.com SaaS 風格之腰圍指引彈窗，提供 Esc 監聽、遮罩防誤觸與 Accessible Dialog 規格。
- [x] **內建主題自適應 SVG 向量圖解**：提供肋骨下緣、腸骨上緣、肚臍水平基準與刻度皮尺人體工學示意圖，並預留 `public/images/waist-guide.png` AI 圖片優先載入槽。
- [x] **三步驟標準指引與健康標準**：條列「定位基準點」、「水平服貼」、「自然吐氣結束瞬間讀取」三大準則，並附上衛福部成人健康腰圍標準（男 < 90cm / 女 < 80cm）。
- [x] **雙入口引導整合**：於主畫面速記列 `MetricQuickInput` 腰圍輸入框與設定面板 `SettingsModal` 腰圍開關標題旁整合 `Info` 微型按鈕，零版面抖動 (Zero CLS)。

---

### 20. 跨裝置同步強健性修復：軟刪除墓碑、時序倒置防護與防抖推播 — ✅ 已完成交付
- [x] **飲食條目軟刪除墓碑機制 (Tombstone)**：`deleteEntry` 改採標記 `deletedAt` 軟刪除，`useCalo()` 自動透過 `useMemo` 過濾未刪除項目，保留 30 天墓碑傳遞給跨端設備，徹底杜絕已刪除資料死灰復燃。
- [x] **有效仲裁時間戳納入 `deletedAt`**：修復 `getEntryTimestamp`，以 `Math.max(deletedAt, updatedAt, createdAt)` 進行 LWW 裁決，保證刪除動作在多端同步中穩健勝出。
- [x] **偏好設定時間戳持久化 (`CONFIG_UPDATED_AT_KEY`)**：修正 `getLocalSnapshot()` 使用動態 `Date.now()` 造成的時序倒置問題，確保次級設備連線時依據真實修改時間戳決定新舊，避免手機舊設定反向覆蓋雲端。
- [x] **本地資料異動 1.5 秒防抖自動同步**：在所有資料寫入操作觸發 `calo_local_mutated` 事件，同步模組防抖 1.5 秒自動推送到雲端 Redis，並在視窗關閉/切換分頁 (`visibilitychange: hidden`) 時立即 Flush 送出。
- [x] **全方位喚醒與純事件驅動節能同步 (Event-Driven On-Demand Sync)**：補齊 `window.focus`、`pageshow` 與 `online` 事件，手機解鎖拿開或點進分頁即刻對齊雲端；全面移除無意義的 30 秒定期定時輪詢，杜絕掛機消耗，兼顧零延遲無感體驗與節省 99% 的 Redis 請求額度。
- [x] **帳號選單極簡化**：因全站已具備全自動防抖推播與多重生命週期喚醒拉取，正式移除手動「立即同步」按鈕，僅保留「暫停／恢復」控制與狀態燈號，視覺更俐落且符合自動同步定位。

---

### 21. 常用速選標籤桌面端拖曳與滑動互動優化 (Drag-to-Scroll) — ✅ 已完成交付
- [x] **獨立橫向滑動 Hook (`useDragScroll`)**：封裝網頁版滑鼠左鍵按壓拖曳（Drag-to-Scroll）與滾輪水平平移轉換，零外部相依。
- [x] **拖曳與點擊分離防誤觸機制**：以 5px 作為拖曳門檻，拖曳滑動放開時在事件捕獲階段攔截 click 事件，徹底杜絕滑鼠滑動放開時誤選食物條目。
- [x] **手勢游標與選取防護**：滾動容器常態呈現 `cursor-grab`，拖曳中切換為 `cursor-grabbing select-none`，操作更流暢自然。
- [x] **規範與規格文件同步**：更新 `docs/spec/diet/quick-chips.md` 規格定義，確保團隊開發對齊。

---

### 22. 智慧餐別時段聯動與食物即時補全 (Smart Meal Tags & Autocomplete) — ✅ 已完成交付
- [x] **經典三餐時段自動推導與切換膠囊 (`MealSegmentControl`)**：依使用者開啟當前時段（早 05:00-11:00、午 11:00-16:30、晚 16:30-05:00）自動預選對應餐別，具備 44px 觸控面積與 Cal.com 經典 3 格等寬佈局；採用 `border-transparent` 恆定邊框與純顏色過渡，徹底消除切換瞬間之黑框閃爍。
- [x] **餐別獨立高頻標籤池 (`QuickChips`)**：常用速選依所選餐別動態過濾 Top 8~10 高頻常吃項目，早餐黑咖啡、蛋餅不再被昨晚宵夜沖刷洗掉；當該餐別記錄為空時以輕量提示保持排版高度穩定 (Zero CLS)。
- [x] **食物名稱 1 鍵歷史即時聯想 (`FoodAutocomplete`)**：食物名稱輸入 $\ge 1$ 個字元浮現全量歷史前綴與模糊匹配候選（最多 5 筆），點選後自動帶入數值並將焦點智慧跳轉至「熱量輸入框」，方便微調或直接敲 Enter 送出。
- [x] **50 項歷史標籤庫垂直置中對話框 (`FoodLibraryDrawer`)**：標籤列末端提供次級「＋更多」微型膠囊，喚起標準垂直水平置中 Modal，支援即時搜尋與全日/早/午/晚 4 大分頁，解決 50 顆標籤平鋪的「標籤海」認知混亂與底部抽屜上空下滿問題。
- [x] **明細單一流水帳與餐別微型徽章**：今日紀錄維持 100dvh 單頁時間倒序排版，每筆項目清晰前綴 `[早餐]`、`[午餐]` 等微型徽章。
- [x] **資料架構完全向下相容**：`CaloEntry` 擴充可選 `mealType?: MealType`，歷史舊資料（含舊版 snack）透過 `createdAt` 時間戳自動動態推導歸類，備份還原（v1/v2）與雲端 Upstash Redis 同步 100% 安全無失真。

---

### 23. TDEE 計算機行動端體驗優化：免責卡片緊湊化與首屏 CTA 直出 — ✅ 已完成交付
- [x] **消除行動端虛假底部 (False Floor)**：精煉 `TdeeCalculator` 免責聲明文字為核心提示，並將免責卡片內距與間距緊湊化（縮減約 45% 縱向高度），消弭手機版小螢幕視窗截斷問題。
- [x] **行動端 CTA 首屏無摩擦露出**：讓「我已充分了解並同意，開始試算」主行動按鈕在手機端直接出現在可視區（Above the fold），無需滑動即可點擊，大幅降低操作摩擦力。
- [x] **防抖動骨架屏高度同步**：將 SSR/客戶端未掛載狀態之骨架屏高度自 `h-44` 同步微調至 `h-32`，徹底杜絕掛載時的版面佈局位移 (CLS)。

---

### 24. 程式碼品質與 React 19 渲染純度規範重構 (Code Quality & React Purity) — ✅ 已完成交付
- [x] **消除 Effect 內同步 State 變更 (`react-hooks/set-state-in-effect`)**：重構 `FoodAutocomplete` 與 `FoodLibraryDrawer`，全面捨棄在 `useEffect` 中同步執行 `setState` 的反模式，改採 React 官方推薦之「Render 階段狀態調整 (Adjusting state during rendering)」模式，杜絕串聯渲染 (Cascading Renders)。
- [x] **排除 Render 階段非純函式調用 (`react-hooks/purity`)**：重構 `QuickChips` 頻率計分算法，以資料集內部最新條目時間戳作為權重衰減基準，徹底移除 `useMemo` 內部的 `Date.now()` 非純函式，確保元件具備 100% 冪等性與 React 19 編譯器相容性。
- [x] **清理未使用的變數與型別匯入**：清理 `auth.ts`（NextAuth `jwt` 回呼未使用之 `user` 參數）、`TrendSummaryCard`（未使用的 `Sparkles`、`Flame`、`TrendingUp` 圖示）以及趨勢圖表 `monthly-bar-chart.tsx`、`yearly-bar-chart.tsx` 之未使用型別，實現 `npm run lint` 0 errors、0 warnings 乾淨交付。

---

### 25. 常用速選標籤行動端體驗優化 (Quick Chips Mobile UX) — ✅ 已完成交付
- [x] **取消點擊標籤時之強制聚焦 (No-Focus on Tap)**：點擊常用食物標籤（`QuickChips`、`FoodAutocomplete`、`FoodLibraryDrawer`）時不再主動調用 `caloriesInput.focus()`，徹底杜絕行動裝置在點選後自動喚起虛擬小鍵盤推擠畫面與遮擋「記錄」按鈕的痛點；點選後資料即時填妥，使用者可一鍵直擊「記錄」完成無摩擦記帳。

---

### 26. 食物記錄表單條件式一鍵清空機制 (Conditional Form Quick Reset) — ✅ 已完成交付
- [x] **條件式重置圖示按鈕 (`RotateCcw`)**：於「記錄」按鈕同列右側設置微型次級按鈕（`w-10 h-9.5`），僅在表單任一欄位（名稱、熱量、蛋白質）含有內容時動態呈現。
- [x] **誤觸速選標籤零成本還原**：點擊速選標籤或手動輸入後若欲重新輸入，點選重置按鈕即可一鍵清空全部 3 個輸入欄位並關閉聯想選單，免除逐欄手動 backspace 刪除之高操作摩擦。
- [x] **空狀態維持 100% 全寬大拇指熱區**：當表單為空時，重置按鈕不渲染，「記錄」按鈕維持 100% 盲按熱區，符合 Cal.com 極簡防干擾設計美學。

---

### 27. 手機 App (PWA) 偏好設定引導與 React 19 外在狀態管理 (Mobile PWA & External Store) — ✅ 已完成交付
- [x] **偏好設定獨立 PWA 引導模組 (`SettingsModal`)**：於身體指標追蹤與備份管理之間配置「手機 App 安裝 (PWA)」獨立 Accordion，支援四種情境動態響應：
  - `standalone`：已安裝為 App 時呈現「已安裝為 App / 正在以獨立模式運行」綠色徽章。
  - `installable`：Chromium / Android 環境觸發 `beforeinstallprompt` 一鍵安裝原生彈窗按鈕。
  - `ios`：iOS 系統（Safari / Chrome / 內建瀏覽器）統一提供三步驟條列教學（分享按鈕 $\to$ 加入主畫面 $\to$ 新增）。
  - `manual`：其他桌面或手動環境提供選單「安裝應用程式」指引。
- [x] **React 19 外部狀態訂閱 Hook (`usePwaInstall`)**：採用 React 官方 `useSyncExternalStore` 訂閱媒體查詢 `(display-mode: standalone)` 與環境狀態快照，將狀態判定轉為純衍生資料 (Derived state)，杜絕 `useEffect` 內部同步 `setState` 與串聯渲染 (`react-hooks/set-state-in-effect`)，達成 Lint 與 TypeScript 0 錯誤。

---

### 28. 全方位 SEO 升級與 PWA 規範健全化 (SEO & PWA Rich Snippets) — ✅ 已完成交付
- [x] **Web App Manifest 規範補齊 (`app/manifest.ts`)**：加入 `id: "/"`、`categories`（health, lifestyle, productivity）、`orientation: "portrait"` 與 `lang: "zh-TW"`；針對 512x512 圖標新增 `purpose: "maskable"` 宣告，達成 Google Lighthouse PWA 滿分標準。
- [x] **iOS Apple Web App 與搜尋關鍵字配置 (`app/layout.tsx`)**：配置 Next.js 16 官方 `appleWebApp`（`capable: true`、`statusBarStyle: "default"`、`title: "CaloLite"`）強化 iOS 主畫面圖示與獨立視窗整合；注入 12 組長尾搜尋關鍵字 (`keywords`)。
- [x] **Schema.org FAQPage 豐富結構化問答資料 (`@graph`)**：在全域 JSON-LD 透過 `@graph` 關聯 `WebApplication` 與 `FAQPage`，針對「如何安裝 PWA」、「資料本機隱私保護」與「TDEE 每日熱量預算計算」建立結構化問答，爭取 Google 搜尋結果第一頁之展開式問答卡片 (Rich Snippets) 曝光版位。

---

### 29. 代謝重置日 (Refeed Day) 策略性排程與 TDEE 智慧安全錨定 — ✅ 已完成交付
- [x] **實證同儕審查文獻整合 (`lib/refeed.ts`)**：
  - 整合國際減脂權威臨床試驗 MATADOR 研究（Nature / Int J Obes 2017，間歇性維持熱量飲食休息保留代謝率並多減 33% 脂肪）。
  - 整合瘦素 (Leptin) 內分泌與高碳回補研究（Dirlewanger et al., Am J Clin Nutr 2000 / PubMed PMID: 11063440，短期優質碳水化合物回補促進飽足荷爾蒙分泌與能量消耗）。
- [x] **TDEE 智慧安全錨定機制**：
  - 重置日目標熱量自動鎖定在個人維持熱量（TDEE 100%，赤字歸零），確保**不超過 TDEE 上限、100% 不囤積體脂肪**。
  - 無 TDEE 個人參數時，自動啟用備用補償加成（預設 +400 kcal，約一份優質麵包）。
- [x] **偏好設定手風琴模組 (`SettingsModal`)**：
  - 新增「代謝重置日 (Refeed Day)」折疊區塊，支援自由開關、5/7/10/14 天循環週期切換與起算基準日設定。
  - 內建同儕審查文獻外連標籤（MATADOR 研究 Nature 期刊、PubMed 瘦素調控研究），並附常駐科普免責提示（消除次日肝醣水合之體重上升焦慮）。
- [x] **首頁進度條動態響應 (`CalorieProgress` & `page.tsx`)**：
  - 當前選取日期若適逢代謝重置日，頂部點亮專屬金色 ⭐ 徽章（`今日為代謝重置日 (Refeed Day)`）。
  - 目標熱量自動切換為維持熱量上限，消除日常赤字過度的心理崩潰感。
- [x] **7 日微型走勢與月度圖表雙重註記 (`micro-trend.tsx` & `monthly-bar-chart.tsx`)**：
  - 走勢圖對應點位微標金色五角星（★），長條圖採用琥珀金色調。
  - 單日摘要與 Tooltip 標註「⭐ 重置日」，並自動依當日有效目標計算超標，杜絕誤報。
- [x] **資料持久化與備份相容 (`CaloProvider`)**：
  - `refeedSettings` 存入 IndexedDB 本機永久儲存庫。
  - JSON 備份匯出與還原（v2）完全支援向後相容。

---

### 30. TDEE 計算機身高與體重小數點精度升級 (Decimal Precision UX) — ✅ 已完成交付
- [x] **身高與體重全量支援 0.1 精細刻度 (`tdee-calculator.tsx`)**：
  - 身高輸入框（Height）`step` 調整為 `0.1`，placeholder 更新為 `例如：175.5`。
  - 體重輸入框（Weight）配置 `step="0.1"`，placeholder 更新為 `例如：68.5`。
  - 計算層（`calculateBMR`）完美保留 Mifflin-St Jeor 浮點數精度，確保每日微幅體重/體態變化推估 100% 精準。

---

### 31. 設定手風琴折疊卡片防垂直擠壓與單層捲動優化 (Accordion Flex-Shrink Guard) — ✅ 已完成交付
- [x] **根除 Flexbox 垂直擠壓 (`accordion.tsx`)**：
  - 於 `Accordion` 根層容器與標題按鈕全面注入 `shrink-0` 護盾，徹底杜絕 Flexbox 在任一項目展開高度增加時，自動壓縮其他未展開卡片之文字與 Padding 的問題。
  - 保證「目標熱量科學試算」、「身體指標追蹤」、「手機 App 安裝」等所有未展開卡片之標題與副標題永遠保持充足間距與標準高度。
- [x] **消除雙層巢狀滾動摩擦 (No Nested Scrollbars)**：
  - 移除卡片內部 `max-h-[220px]` 與區域性 `overflow-y-auto`，讓展開內容完整自然延伸，由外層 Modal 容器統一提供單一平滑捲動，顯著提升行動裝置滑動體驗。

---

### 32. 設定彈窗全局空間舒展與防截斷上下分層重構 (Settings Modal De-clutter UX) — ✅ 已完成交付
- [x] **Modal 容器寬度擴展 (`settings-modal.tsx`)**：
  - 將對話框自 `max-w-sm` (384px) 提升為 `max-w-md` (448px)，橫向舒展 64px 呼吸空間，徹底釋放多欄按鈕擁擠壓力。
- [x] **目標套用按鈕上下分層防截斷 (`tdee-calculator.tsx`)**：
  - 「高效減脂 (-20%)」與「維持體重」按鈕重構為上下分層排版（首行標籤、次行數值與套用 CTA），徹底消滅文字被腰斬截斷為 `(-2...` 的問題。
---

### 33. 全面升級 Apple HIG 與 Apple Health 設計美學系統 (Design System Evolution to Apple HIG) — ✅ 已完成交付
- [x] **工作區設計指引規範重構 (`.kiro/steering/ui-ux.md`)**：
  - 由原先 Cal.com SaaS 規範全面切換至 Apple HIG 現代健康美學與 [`docs/DESIGN.md`](../../DESIGN.md)。
  - 確立階層化圓角（按鈕與標籤 `rounded-full`、卡片 `rounded-2xl`）、44px 觸控、防抖佈局與 Apple Health 環形進度儀表（Activity Rings）閉環心理學。
- [x] **全域色彩與設計 Tokens 重塑 (`app/globals.css`)**：
  - 淺色模式：畫布切換至 Apple Canvas Parchment 羊皮淺灰（`#f5f5f7`），卡片切換至純白懸浮高亮（`#ffffff`），文字套用 Apple Ink 墨水黑（`#1d1d1f`），主色採用 Apple Action Blue（`#0071e3`）與 Health Emerald（`#34c759`）。
  - 深色模式：採用 Apple OLED Pure Black（`#000000`）與 Dark Surface 次級暗灰（`#1c1c1e`）。
- [x] **首頁熱量卡片重構為 Apple Health Activity Ring 環形儀表 (`calorie-progress.tsx`)**：
  - 由單一橫條進度條升級為雙軸佈局：左側 116px Apple 標誌性環形儀表盤（中央直覺展示剩餘/超標額度、外圈健康綠圓潤圓弧閉環）、右側整齊羅列已攝取熱量、百分比、蛋白質微型進度條與目標行內即時編輯。
---

### 34. 正統 Apple Glassmorphism 毛玻璃材質重塑與色彩精修 (Pure Glass & Obsidian Ink) — ✅ 已完成交付
- [x] **徹底根除廉價實心藍大按鈕與水泥死灰塊 (`app/globals.css`)**：
  - 主色回歸 Apple 旗艦級 Ink 曜石墨黑（`#1d1d1f`），「記錄」主按鈕全面採用高雅黑白圓角膠囊（`rounded-full`），杜絕刺眼的高彩度藍色磚頭。
  - 邊框改用超精細微透明描邊 `border-black/[0.08]`，注入 `backdrop-blur-2xl` 毛玻璃微透水潤感。
- [x] **Apple 環形儀表精密化與漸層雕刻 (`calorie-progress.tsx`)**：
  - 注入 Apple 專屬 SVG LinearGradient 微漸層（翡翠薄荷綠、香檳琥珀金、珊瑚玫瑰紅）。
  - 筆觸優化為細緻 7.5px，底環套用微透軌跡 `stroke-black/[0.04]`，圓心數值重構為典雅大氣排版。
- [x] **全域表單、日期膠囊與標籤去灰純化 (`page.tsx`、`date-navigator.tsx`、`metric-quick-input.tsx`、`quick-chips.tsx`)**：
  - 輸入框全面改為純白浮動晶透盒（`bg-white dark:bg-zinc-800`），告別髒灰色塊。
  - 日期翻頁器與餐別分段器升級為一體成型膠囊盒，體態儲存按鈕升級為圓形膠囊。

---

### 35. 下拉選單實體遮罩防透化與全站彈窗表單純白精修 (Solid Dropdown & Universal Pure Inputs) — ✅ 已完成交付
- [x] **下拉選單實體純白遮蔽 (`user-account-menu.tsx`)**：
  - 帳號選單浮層升級為 `bg-white dark:bg-zinc-900 shadow-[0_12px_40px_rgba(0,0,0,0.14)]` 實心遮蔽底層，徹底根除底層「2346 kcal」大黑字透光疊字問題。
- [x] **全站所有輸入框徹底消滅灰底 (`tdee-calculator.tsx`、`settings-modal.tsx`、`food-library-drawer.tsx`)**：
  - TDEE 計算機（年齡、身高、體重、活動強度 PAL、性別膠囊）、設定彈窗（自訂目標、自訂天數）與食物庫搜尋框，全部對齊首頁升級為純白浮動晶透盒（`bg-white dark:bg-zinc-800 border-black/[0.08]`）。

---

### 36. 資料備份純白膠囊按鈕升級與 Local-First 雲端架構描述校準 (`settings-modal.tsx`) — ✅ 已完成交付
- [x] **資料備份按鈕全面純白膠囊化**：
  - 「匯出備份 (.json)」與「匯入還原備份」由灰色方塊升級為 Apple 純白晶透圓角膠囊按鈕（`rounded-full bg-white border-black/[0.08] shadow-xs`）。
- [x] **架構描述客觀對齊真實雙向同步功能**：
  - 將舊版「絕不回傳任何伺服器」修正為現代「本機優先 (Local-First) 與資料主權」架構描述，明確說明訪客模式下 100% 離線 IndexedDB，登入第三方帳號後自動同步加密雲端快照，並保留隨時一鍵銷毀雲端備份的完整資料主權。

---

### 37. 全站 SEO 結構化資料、PWA 說明與設計規範註解精準校準 — ✅ 已完成交付
- [x] **全站 JSON-LD FAQ 結構化資料描述校準 (`app/layout.tsx`)**：
  - 將 Google 搜尋問答中「絕不上傳伺服器」的矛盾修正為客觀準確的「訪客模式下不上傳，登入後安全同步加密雲端，隨時可一鍵銷毀」。
- [x] **PWA 手機安裝底部說明精準化 (`settings-modal.tsx`)**：
  - 由原本武斷的「所有資料皆儲存於本機」修正為「採用本機優先儲存，離線隨時可用」。
- [x] **全站程式碼註解清潔**：
  - 全面將殘留之 Cal.com 註解對齊為 Apple HIG 現代介面美學標準。

---

### 39. iOS Safari 深色模式色彩混亂修復與語意 Design Tokens 全面校準 — ✅ 已完成交付
- [x] **根除 iOS Safari 系統深色模式樣式穿透問題 (`app/globals.css`、`app/layout.tsx`)**：
  - 在 `app/layout.tsx` 的 `viewport` 加入 `colorScheme: 'light'`，並於 `html` 設定 `style={{ colorScheme: "light" }}`，明確告知 iOS Safari 當前為淺色外觀。
  - 在 `app/globals.css` 透過 `@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));` 與 `:root { color-scheme: light; }` 杜絕 Tailwind v4 預設跟隨 `@media (prefers-color-scheme: dark)` 導致深色穿透與黑底黑字的問題。
- [x] **落實 Design Tokens 規範清理硬編碼調色盤 (`app/page.tsx`、`components/*`)**：
  - 清理首頁卡片、進度條、日期切換器、餐別分段器、體態輸入與快捷標籤中違規之 `dark:bg-zinc-900/80`、`dark:bg-zinc-800` 等硬編碼。
  - 全面回歸標準語意 Class：`bg-card`、`bg-muted`、`border-border`，確保全站色彩邏輯一致純淨。

---

### 40. 全站 Tailwind CSS v4 Canonical Classes 現代化升級與過時類別全面清理 — ✅ 已完成交付
- [x] **升級漸層語法至 v4 現代規範 (`calorie-progress.tsx`)**：
  - 將過時的 `bg-gradient-to-r` 替換為 Tailwind v4 標準 Canonical 類別 `bg-linear-to-r`（採用現代 OKLab 色彩差值演算法）。
- [x] **尺寸 Spacing 規格標準化 (4px 步進值替換任意像素)**：
  - 全站 10+ 個元件全面將 `[...px]` 改寫為 Tailwind v4 原生支援之小數 Spacing 語法：
    - `w-[114px]` / `h-[114px]` -> `w-28.5` / `h-28.5`
    - `min-h-[36px]` / `min-w-[36px]` / `max-w-[36px]` -> `min-h-9` / `min-w-9` / `max-w-9`
    - `h-[268px]` -> `h-67`
    - `max-h-[136px]` / `max-h-[128px]` -> `max-h-34` / `max-h-32`
    - `h-[46px]` / `h-[30px]` -> `h-11.5` / `h-7.5`
    - `min-w-[78px]` / `min-w-[110px]` -> `min-w-19.5` / `min-w-27.5`
    - `min-h-[52px]` / `min-h-[220px]` -> `min-h-13` / `min-h-55`
    - `max-w-[240px]` / `max-w-[270px]` -> `max-w-60` / `max-w-67.5`
- [x] **透明度與邊框全面收斂為 Design Tokens 與簡寫語法**：
  - 清理 `border-black/[0.08]`、`dark:border-white/10`，全數收斂至標準 `border-border` 與 `bg-card`。
  - 將所有 `hover:bg-black/[0.05]`、`hover:bg-black/[0.03]` 簡寫為 Tailwind v4 標準 `hover:bg-black/5`。
  - 清理全站所有元件殘留之 `dark:` 樣式，徹底消除編輯器（Tailwind IntelliSense）中所有的 `suggestCanonicalClasses` 建議提示。

---

### 41. Tailwind CSS v4 具名 Utility 規範化與 Skill 開發指引建立 — ✅ 已完成交付
- [x] **全站 SVG 筆畫與微距位移標準化 (`stroke-2` / `stroke-1` / `-translate-y-px`)**：
  - 依照 `node_modules/tailwindcss` 內建 theme 規格，將所有不合規範的方括號寫法改為標準 Canonical Classes：
    - `stroke-[2]` -> `stroke-2`（全站 25 處全面修正）
    - `stroke-[1]` -> `stroke-1`（全站 4 處全面修正）
    - `-translate-y-[1px]` -> `-translate-y-px`（全站 2 處全面修正）
  - 徹底杜絕 VS Code Tailwind CSS IntelliSense `suggestCanonicalClasses` 警告提示。
- [x] **建立 `tailwindcss-v4` Agent Skill 指引文件 (`.agents/skills/tailwindcss-v4/SKILL.md`)**：
  - 比照 `nextjs-modern` 之高標準規格撰寫，專注於 Tailwind CSS v4 的現代架構與開發規範。
  - 明確指示：**必須以工作區 `node_modules/tailwindcss` 內的實際樣式定義為核心基準**核對 classes，嚴禁依賴過往 v3 舊經驗。
  - 完整涵蓋：CSS-First 架構 (`@theme`、`@custom-variant`)、Canonical Classes 對照表、4px 步進值 Spacing 原則、Design Tokens 規範、**元件優先抽象原則（Component-First，禁止於 CSS 捏造自訂 class 或濫用 `@apply`）**與各分層防錯 Checklist。

---

### 42. 還原 Apple 原生水潤微透按鈕底色與立體層次 — ✅ 已完成交付
- [x] **還原輔助按鈕與標籤水潤透光感 (`app/page.tsx`、`components/*`)**：
  - 清空重設按鈕（`RotateCcw`）改回 Apple 原生透光階層 `bg-black/4 hover:bg-black/8`，找回通透質感。
  - 「回到今日」按鈕與流水帳徽章改回 `bg-black/4`，在卡片毛玻璃背景上形成自然水潤微透效果。
  - 「早/午/晚」餐別切換器（`MealSegmentControl`）外槽還原為 `bg-black/4`，選中項還原細緻懸浮陰影 `shadow-[0_2px_8px_rgba(0,0,0,0.06)]`。
  - 常用食物標籤（`QuickChips`）與「更多」按鈕還原微透底色 `bg-black/3` 與虛線微描邊 `border-black/10`。
  - 「趨勢 ↗」按鈕與蛋白質進度槽還原微透黑層次 `bg-black/3`、`bg-black/4`。
- [x] **主送出按鈕操作體驗強化 (`app/page.tsx`)**：
  - 核心「記錄」膠囊按鈕明確補齊 `cursor-pointer` 與 `hover:bg-foreground/90`，維持頂級曜石墨黑視覺重心與點擊反饋。
  - 全面兼顧 Safari 100% 穩定相容性與 Apple HIG 極致視覺美學。

---

### 43. 代謝重置日 (Refeed Day) 完整接入跨裝置雲端雙向同步 — ✅ 已完成交付
- [x] **擴充雲端快照負載模型與 LWW 仲裁演算法 (`lib/utils/sync-merge.ts`)**：
  - 在 `CloudSyncPayload` 正式補齊 `refeedSettings?: RefeedSettings | null;` 欄位。
  - 在 `mergeSnapshots` 合併演算法中，將代謝重置日納入偏好設定比對矩陣，依據 `exportedAt` 時間戳進行無縫 LWW 雙向仲裁，向下相容歷史快照。
- [x] **全自動本機讀取與雲端回寫 (`hooks/useCrossDeviceSync.ts`)**：
  - 於 `getLocalSnapshot` 加入讀取 `calo_lite_refeed_settings`，打包至同步 Payload。
  - 於 `syncNow` 檢測到雲端新版本時，自動回寫本機 IndexedDB 並廣播 `calo_data_synced` 事件，使前端無感即時刷新。
  - 於 `validateSyncPayload` 補齊資安防護檢查，防範異常竄改資料注入。
  - 結合既有 `calo-provider.tsx` 的 `updateRefeedSettings` 異動廣播，實現跨裝置 2 秒防抖即時自動同步。

---

### 44. 偏好設定必綁雲端同步全域規範與落地檢核表建立 — ✅ 已完成交付
- [x] **全域協作守則升級 (`AGENTS.md`)**：
  - 在全域規則中新增「**偏好設定必綁雲端同步 (Cloud Sync Protocol)**」強制約束。
  - 明確指示：凡涉及新增或調整任何使用者偏好設定、目標數值、體態參數、計算模型、排程規則或持久化資料，**必須同步接入跨裝置雲端同步與手動備份**，嚴禁建立單機孤立狀態。
- [x] **制定架構與同步指引文件 (`.kiro/steering/architecture.md`)**：
  - 正式建立工作區核心架構規範文件，設定 `inclusion: always` 每次對話主動載入。
  - 明確定義「**零孤立狀態 (Zero Isolated State)**」原則與新增設定時的 **4 大必改檔案清單**：
    1. `lib/utils/sync-merge.ts`（Payload 擴充 + LWW 仲裁 + 變更比對矩陣）
    2. `hooks/useCrossDeviceSync.ts`（IndexedDB Key + `getLocalSnapshot` 打包 + `syncNow` 本機回寫 + `validateSyncPayload` 安全防禦）
    3. `components/providers/calo-provider.tsx`（更新時間戳 `CONFIG_UPDATED_AT_KEY` + 異動廣播 `dispatchLocalMutation`）
    4. `components/settings-modal.tsx`（JSON 手動匯出入備份防禦還原）
  - 補齊 Pre-Commit Verification 自我檢核清單，徹底杜絕多裝置資料斷層問題。

---

### 45. 雲端同步註冊名額限制 (Quota Gate) 與 Discord Webhook 智能運營 — ✅ 已完成交付
- [x] **ADR 架構決策確立 (`docs/execution-records/decisions/2026-10-02_rejection-of-admin-console-in-favor-of-discord-webhook.md`)**：
  - 確立「隱私至上、Zero-UI、免自建 `/admin` 後台」之定案。
  - 將運營監控移轉至手機端 Discord Webhook，需要手動清理成員時依託 Upstash 官方 Data Browser，免除維護 PII 與後台路由之沈重負擔。
- [x] **單例共用 Redis 連線實例抽象 (`lib/upstash.ts`)**：
  - 統一集中 Upstash 實例化邏輯，消除跨 DAL 重複建立 client。
- [x] **Discord Webhook 三級通知模組 (`lib/discord.ts`)**：
  - 🟢 **INFO**：新用戶登入成功時，背景非同步推播附帶 ASCII 進度條（如 `[████░░░░░░] 23 / 50 (46%)`）之綠色 Embed 卡片。
  - 🟡 **WARN**：名額額滿時，推播紅色攔截警戒卡片，提醒評估擴容。
  - 🔴 **CRITICAL**：捕捉 Redis 連線超時或配額耗盡異常，內建 **5 分鐘記憶體冷卻保護 (Throttle)**，嚴防連線中斷引發 Webhook 暴衝與 Discord 429。
- [x] **Redis Lua Script 原子性防競態名額閘門 (`lib/dal/quota.ts`)**：
  - 封裝 `CLAIM_SLOT_LUA` 於單一 `redis.eval` 腳本（1 次 Command），毫秒級判定老用戶放行、滿額阻斷、新用戶佔位，杜絕並發溢流穿透。
  - 實作 `getSyncCapacity()` 供 API 查詢，實作 `releaseSyncSlot(userId)` 供銷毀快照時自動釋回名額。
- [x] **前置 UX 預警與狀態 API (`app/api/auth/capacity/route.ts` & `components/auth/login-dialog.tsx`)**：
  - 提供帶有 `s-maxage=60, stale-while-revalidate=30` 快取之輕量容量 API。
  - `LoginDialog` 開啟時預先探測容量，名額達標時動態切換按鈕文字與黃橘色提醒，並醒目標注「本機資料 100% 完整留存且正常使用」之安心保證。
- [x] **OAuth 被拒全域捕捉彈窗 (`components/auth/auth-error-toast.tsx`)**：
  - 當用戶繞過前端檢查在 Auth 握手端被拒時，友善攔截 `?authError=QUOTA_FULL` 彈窗說明，並自動清除 URL 參數保持網址乾淨。
- [x] **名額動態釋放閉環 (`lib/dal/sync.ts`)**：
  - 當使用者點選「永久刪除雲端資料」時，除抹除 Redis 快照外，同步自 `sync:registered_users` 與 `sync:users:last_active` 移除，名額自動 +1。

---

### 46. 食物名稱即時聯想鍵盤 Enter 一鍵帶入與輸入法組字防護 — ✅ 已完成交付
- [x] **鍵盤方向鍵與 Enter 深度協同**：
  - 在 `components/food-autocomplete.tsx` 擴充 `inputRef` 屬性，將鍵盤監聽精確綁定於 `<input id="food-name">`。
  - 當下拉浮層展開且使用者透過方向鍵選取項目時（`activeIndex >= 0`），按下 `Enter` 立即自動填入「食物名稱」、「熱量 (kcal)」與「蛋白質 (g)」，自動關閉浮層並聚焦於熱量輸入框，達成與滑鼠點擊完全一致的極速速記體驗。
  - 當未選取建議項目時（`activeIndex === -1`），按下 `Enter` 維持標準速記切換，直接跳焦至熱量輸入框，不覆蓋使用者自打之新菜名。
- [x] **繁體中文輸入法組字防護 (IME Composition Guard)**：
  - 加入 `if (e.isComposing) return;` 防護，杜絕注音/拼音輸入法在選字敲擊 `Enter` 時誤觸選單關閉或提前跳焦。
- [x] **浮層點擊外部自動收合 (Click Outside Guard)**：
  - 補齊 `document` 層級的 `mousedown` 與 `touchstart` 監聽，點擊輸入框與建議浮層以外區域時智慧收起清單。
- [x] **無障礙屬性升級 (WAI-ARIA Combobox)**：
  - 輸入框補齊 `role="combobox"`、`aria-autocomplete="list"`、`aria-expanded` 與 `aria-controls`。
  - 下拉浮層與選項補齊 `role="listbox"`、`role="option"`、`aria-selected` 與對應 `id` 識別碼。

---

### 47. 儀表盤 Motion 14 Apple 旗艦級流體彈簧進度環與物理跳動計數器 — ✅ 已完成交付
- [x] **Motion 14 (`motion/react`) 物理流體進度環 (`components/calorie-progress.tsx`)**：
  - 徹底捨棄割裂的卡通貼圖臉，回歸 Apple 呼吸留白與高雅排印。
  - 使用 `useSpring` 阻尼物理引擎（`stiffness: 60, damping: 20`）驅動 SVG `pathLength`，數值變化時如液體注入般向前奔湧並帶有有機微回彈。
- [x] **物理彈簧動態數字計數器 (`SpringNumber`)**：
  - 封裝高階 Spring Counter，支援整數與浮點小數（`decimals` 精度）。
  - 中央差距卡路里、右側今日已攝取大數字，以及**蛋白質即時攝取量（1 位小數）** 全面接入。
  - 記錄食物或更新目標時，熱量與蛋白質數字如精密滾輪般彈性跳動過渡，營造 Apple Watch 頂級精密儀表觸覺感。
- [x] **狀態切換平滑轉場 (`AnimatePresence`) 與有機水潤光影**：
  - 「超標」與「剩餘」膠囊標籤在切換時具備 Spring 滑入淡出動態，杜絕生硬跳閃。
  - 當今日接近達標/閉環時，圓環背後浮現翡翠金綠的微呼吸波紋；超標時轉為柔和珊瑚暖光，維持克制高階質感。
- [x] **蛋白質微儀表 Motion 彈簧展開**：
  - 蛋白質次指標膠囊進度條接入 `motion.div` Spring 動態，與主圓環協調呼應。

---

### 48. 代謝重置日 (Refeed Day) 進度儀表微光色彩語意對齊優化 — ✅ 已完成交付
- [x] **色彩語意統一 (`components/calorie-progress.tsx`)**：
  - 修復代謝重置日達標（進度 $\ge 90\%$）時背景呼吸光誤套用平日翡翠綠光（`bg-emerald-500/20`）造成的色系衝突。
  - 接入 `isRefeedDay` 判斷，重置日達標時自動切換為專屬香檳琥珀金柔光（`bg-amber-400/25 dark:bg-amber-400/20`），與重置日膠囊標籤及外環琥珀金漸層（`#fbbf24` ~ `#f59e0b`）達成 100% 視覺語意對齊。

---

### 49. 偏好設定一鍵清空本機資料防呆機制與隱私/服務條款全面同步 — ✅ 已完成交付
- [x] **Provider 本機資料抹除方法 (`components/providers/calo-provider.tsx`)**：
  - 新增 `clearLocalData()` 方法，非同步徹底清除 IndexedDB 內所有飲食、體態、熱量目標與計算參數。
  - 同步重置全域 React Context 狀態，並寫入 `calo_lite_sync_paused = true` 暫停保護態，防止已登入使用者的背景自動同步再次拉取舊雲端快照回填。
- [x] **設定彈窗獨立「重置與抹除本機 (Danger Zone)」手風琴與二次防呆 (`components/settings-modal.tsx`)**：
  - 將抹除操作從「資料備份」手風琴中徹底抽離，獨立出紅色警示圖示的「重置與抹除本機」專屬手風琴，職責涇渭分明。
  - 點擊後喚起高優先級防呆彈窗，提供「先下載備份 (.json) 再清空」與「直接清空」雙操作分支，若為已登入狀態提供友善雲端隔離提示，徹底解決一般使用者無法操作 DevTools 清空 IndexedDB 的痛點。
- [x] **Apple 頂部懸浮膠囊動態 Toast (Spring Floating Toast)**：
  - 清空完成後自動關閉設定彈窗帶使用者回到首頁，親眼見證飲食流水帳與熱量即時歸零。
  - 於畫面正頂部彈出 Apple 風格深色毛玻璃膠囊 Toast（`CheckCircle` 綠勾 + 「本機資料已徹底清空，所有設定與紀錄已恢復初始狀態」），配合 Spring 物理彈簧動態於 3.5 秒後優雅淡出，消除懸空感。
  - **資料備份與匯入還原全面接入**：匯出備份與選取 JSON 還原成功時，同樣自動關閉設定並彈出成功綠勾 Toast（如「還原成功！已恢復 N 筆飲食紀錄與設定」）；若檔案毀損或超過上限則彈出珊瑚紅 `AlertCircle` 警示 Toast，達成全站反饋機制 100% 體驗對齊。
- [x] **法規條款全面同步 (`app/privacy/page.tsx` & `app/terms/page.tsx`)**：
  - 隱私權政策條款 1（本機優先儲存）與條款 5（完整資料掌控權）：載明使用者可直接於介面設定中一鍵清空本機資料，無須手動透過瀏覽器開發者工具抹除。
  - 服務條款條款 2（帳號與資料責任）與條款 3（跨裝置同步）：補強備份建議與本機清除時的雲端隔離保護說明，更新兩者最後修訂日期至 2026-10-03。
---

### 50. 雲端帳號註銷 (Delete Cloud Account) 工作流與 GDPR 隱私/服務條款全面升級 — ✅ 已完成交付
- [x] **帳號選單「註銷並刪除雲端帳號」工作流 (`components/auth/user-account-menu.tsx`)**：
  - 將既有單純之「清空雲端快照」升級為符合 Apple HIG 與 GDPR 被遺忘權的完整「註銷並刪除雲端帳號 (Delete Cloud Account)」工作流。
  - 整合防呆二次確認對話框，明確提示：永久銷毀伺服器快照、釋放連線同步名額、自動登出，並保證本機飲食紀錄 100% 完整保留。
  - 串接 `clearCloudBackup()` (`DELETE /api/sync`) $\rightarrow$ 彈出反饋對話框 $\rightarrow$ 使用者確認後自動清理 `calo_auth_hint` 並觸發 `signOut()` 安全登出，消除清空後又被背景防抖再次同步回傳的矛盾。
- [x] **隱私權政策與服務條款同步修訂 (`app/privacy/page.tsx` & `app/terms/page.tsx`)**：
  - 隱私權政策條款 5（資料掌控權）：載明使用者可隨時一鍵註銷並刪除雲端帳號，系統即刻發送指令實體抹除所有快照、釋放名額並清除 Session Cookie。
  - 服務條款條款 3（跨裝置同步）：明確規範註銷並刪除雲端帳號之法律效力，更新最後修訂日期至 2026-10-09。
- [x] **開源技術手冊同步更新 (`README.md`)**：
  - 於雲端同步核心特色章節補充說明支援一鍵「註銷並刪除雲端帳號」，完全保障個人隱私自主。

---

### 51. 技術手冊架構決策與系統思維 (ADR & Flowchart) 專章升級 — ✅ 已完成交付
- [x] **系統資料流 Mermaid 拓撲圖 (`README.md`)**：
  - 繪製 Local-First 客戶端（UI $\rightarrow$ CaloProvider $\leftrightarrow$ IndexedDB）與雲端漫遊管線（防抖 800ms $\rightarrow$ API Route $\leftrightarrow$ Upstash Redis）的雙軌拓撲 Flowchart。
  - 嚴格遵守 `.kiro/steering/mermaid-style.md` 規範，中文標註為主、技術名詞保留英文，視覺化展現毫秒級本機讀寫與原子級雲端漫遊架構。
- [x] **四大核心技術決策 (ADR) 與工程 Trade-offs 彙整 (`README.md`)**：
  - **決策一 (Local-First 儲存引擎)**：對比傳統雲端 DB，論述 `idb-keyval (IndexedDB)` 達成零延遲、極致隱私、零伺服器開銷與非同步大配額的優勢。
  - **決策二 (純原生 SVG 圖表)**：對比 Recharts / Chart.js 等第三方圖表，論述手刻原生 SVG 幾何運算達成 0 外部依賴、極致輕量與 Next.js 水合零高度抖動（Layout Shift）。
  - **決策三 (無感雲端漫遊與 GDPR 防線)**：論述 800ms 防抖合併快照減少請求頻率，並整合一鍵註銷徹底原子抹除 Redis 快照的 GDPR 被遺忘權實踐。
  - **決策四 (規格驅動開發與狀態邊界)**：論述以 `docs/` 規格驅動 AI 輔助實作，並以 `CaloProvider` 與 Mount Guard 防禦水合不一致的系統思維。

---

### 52. 身體指標 (體重與腰圍) 週趨勢時間錨點修復與歷史週期連動 — ✅ 已完成交付
- [x] **時間錨點演算法擴充 (`lib/body-metrics.ts`)**：
  - 擴充 `calculateMetricTrendPoints` 支援可選 `anchorDate?: Date | number` 參數，解除原本寫死 `now = new Date()` 的限制。
  - 7 日連續計算改以 `anchorDate` 為基準往前動態推算視窗，並將「今」標籤改為比對真實當日日期（`formatMetricDate(new Date())`），杜絕翻閱歷史週時產生的虛假「今」標籤。
  - 將統計數據中的 `latestValue` 調整為依據該 7 日週期的截止日進行上限截斷篩選，精準反映歷史週時點的最新體態數值。
- [x] **週微型趨勢雙指標翻頁連動 (`components/micro-trend.tsx`)**：
  - 在 `MicroTrend` 中將父層傳入之 `anchorDate` 基準日同步注入 `weightTrend`（體重走勢）與 `waistTrend`（腰圍變化）之 `useMemo` 計算，並納入相依陣列。
  - 徹底修復使用者在趨勢頁面點選 `<` / `>` 箭頭翻閱歷史週時，熱量柱狀圖能翻頁但體重與腰圍折線圖定格在當週、導致歷史紀錄看似「全部消失」的非對稱漏洞。
- [x] **圖表空狀態提示語優化 (`components/body-metrics/metric-trend-chart.tsx`)**：
  - 將 `MetricTrendChart` 無數據時的提示文字從「近 7 日尚無紀錄」優化為「該週期尚無紀錄，請於主畫面速記框填寫」，消除翻至無數據歷史週期時的語意矛盾。

---

### 53. 標準腰圍測量指引彈窗 (WaistGuideModal) 層級隔離與純白背景修復 — ✅ 已完成交付
- [x] **React Portal 全域圖層提升與 DOM 脫逸 (`components/body-metrics/waist-guide-modal.tsx`)**：
  - 導入 `createPortal(modalContent, document.body)` 與 `mounted` 水合保護，將腰圍指引彈窗徹底自父容器 `MetricQuickInput` 的 `backdrop-blur-xl` 包含塊（Containing Block）與局部堆疊上下文脫逸。
  - 將層級明確提升至 `z-[100]`，徹底修復在主畫面點選腰圍 `Info` 提示時，彈窗下半部被後方飲食輸入表單（`section.backdrop-blur-2xl`）遮蔽覆蓋、導致測量步驟 2~4 與「我知道了」按鈕無法完整看見的非對稱覆蓋缺陷。
- [x] **彈窗卡片純白底色與不透明度修正 (`components/body-metrics/waist-guide-modal.tsx`)**：
  - 將彈窗主卡片底色自帶 15% 半透明的 `bg-card`（`rgba(255, 255, 255, 0.85)`）改為 100% 不透明之純白 `bg-white dark:bg-[#1c1c1e]`，杜絕後方進度條圓環、代謝重置日文字與蛋白質刻度模糊透出的凌亂視覺。
  - 將遮罩調整為沉浸式高對比深色背景（`bg-black/60 backdrop-blur-xs`），聚焦前景測量教學。
- [x] **醫學測量向量圖底色全白對齊 (`public/images/waist-guide.svg`)**：
  - 將向量示意圖最底層滿版矩形填色由淺灰 `#B8B9BD` 修正為純白 `#FFFFFF`，外層容器同步切換為 `bg-white dark:bg-zinc-800`，使示意圖與彈窗整體達到無縫純白的一體化醫學質感。

---

### 55. 食物標籤黑名單與推薦排除管理（純隱藏方案 A）— ✅ 已完成交付
- [x] **標籤正規化常數與模型封裝 (`lib/tags.ts`)**：
  - 定義 `HiddenTagRecord` 資料結構與 `normalizeTagName` 函式，去除全形/半形空白並轉小寫，確保中英數字混合食物名稱之跨輸入法比對精確度。
- [x] **雲端漫遊協議強制遵循 (Cloud Sync Protocol 4 大必改檔案)**：
  - `lib/utils/sync-merge.ts`：擴充 `CloudSyncPayload` 之 `hiddenTags` 欄位，實作以快照時間戳為準之 LWW 衝突仲裁與變更偵測矩陣。
  - `hooks/useCrossDeviceSync.ts`：定義 `HIDDEN_TAGS_STORAGE_KEY`，補齊 `validateSyncPayload` 陣列驗證守衛、`getLocalSnapshot` 本機打包與 `syncNow` 回寫 IndexedDB。
  - `components/providers/calo-provider.tsx`：提供全域 `hiddenTags`、Memoized `hiddenTagSet`、`hideTag`、`unhideTag`，並在異動時更新 `CONFIG_UPDATED_AT_KEY` 觸發 2 秒防抖自動推播。
  - `components/settings-modal.tsx`：手動 JSON 匯出備份封裝 `hiddenTags`，匯入還原時進行完整防禦性驗證。
- [x] **首頁膠囊長按/右鍵快捷隱藏與 Apple 級 Toast 復原 (`components/quick-chips.tsx`)**：
  - 常用膠囊推薦池自動過濾黑名單食物；支援行動端長按 500ms（帶微震動反饋）與桌面端右鍵喚起「隱藏此標籤」微型懸浮選單。
  - 隱藏後膠囊以彈簧曲線收合淡出、下一順位平滑補位，畫面底部升起 Apple 風格 Toast 通知並提供 5 秒快速「復原」撤回機制。
- [x] **歷史常用標籤庫管理模式與「已隱藏」專屬分頁 (`components/food-library-drawer.tsx`)**：
  - 標籤庫對話框右上角提供「管理」模式開關，進入後食物卡片浮現微型減號徽章，點擊直接排除。
  - 分頁列新增「已隱藏」分頁，清楚列出已排除項目與隱藏日期，支援即時關鍵字搜尋與隨時「恢復推薦」。
- [x] **食物即時輸入自動補全過濾 (`components/food-autocomplete.tsx`)**：
  - 輸入關鍵字時，聯想下拉清單即時過濾已隱藏之黑名單標籤，維持輸入體驗精確潔淨。
- [x] **歷史標籤庫對話框緊湊化與橫向單排修復 (`components/food-library-drawer.tsx`)**：
  - 修復 Tailwind CSS v4 下分頁列垂直跑版為 5 行的缺陷，改採 `flex` + `flex-1` 強制 5 個餐別膠囊橫向單行等寬緊湊並排，高度由 160px 壓縮至 30px。
  - 將標題與計數副標題改為單行內聯排列（`flex items-baseline gap-2`），並將全域邊距收緊至 `gap-2 p-3.5`，上方 Header 佔據面積減少 70%，大幅擴展下方食物清單的瀏覽視野。
- [x] **首頁速選標籤切換餐別超出畫面修復 (`components/quick-chips.tsx`)**：
  - 移除餐別切換時導致舊標籤 DOM 重疊滯留的 `AnimatePresence popLayout`，恢復零延遲瞬切體驗。
  - 最外層與滾動容器補齊 `w-full min-w-0 max-w-full overflow-hidden` 防溢出約束，徹底解決長食物名稱或標籤切換時穿透右側卡片圓角邊界的問題。
























