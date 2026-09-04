# CaloLite 功能盤點日誌 (Changelog & Current Features)

本文件完整記錄 CaloLite 目前已就緒交付之所有功能與架構特性，作為未來評估、規劃與判斷新功能範疇的基礎依據。

---

## 當前已實現功能總覽 (Feature Matrix)

```mermaid
graph TD
    A[CaloLite 核心能力] --> B[P0 生命線: 速記與存儲]
    A --> C[P1 體驗核心: 進度與目標]
    A --> D[P2 功能擴充: 歷史與備份]
    A --> E[架構與體驗: App-Shell & Cal.com SaaS]

    B --> B1[食物名稱與熱量輸入]
    B --> B2[原生 HTML5 驗證]
    B --> B3[單筆流水帳展示與刪除]
    B --> B4[IndexedDB 本機持久化]

    C --> C1[今日已攝取大字體熱量]
    C --> C2[每日目標行內即時修改]
    C --> C3[可視化動態進度條]
    C --> C4[超標與剩餘雙色警示]

    D --> D1[Flatpickr 歷史日期切換]
    D --> D2[單日連點兩下與範圍查詢]
    D --> D3[一鍵 JSON 備份匯出]
    D --> D4[檔案檢驗防禦還原]

    E --> E1[100dvh App-Shell 視窗鎖定]
    E --> E2[清單內部獨立垂直滾動]
    E --> E3[Header 頂部 / Footer 貼底]
    E --> E4[Cal.com 36px 正圓圖示按鈕]
```

---

## 詳細交付清單

### 1. P0 (生命線功能) — 已完成驗收
- [x] **雙欄極簡輸入**：提供食物名稱與熱量數值 (kcal) 欄位，支援 Enter 鍵快速送出。
- [x] **原生 HTML5 表單驗證**：強制必填，數值設定 `min="1"` 與整數 `step="1"`，防止非法空白或負數。
- [x] **今日清單流水帳展示**：即時以時間降序呈現當日記錄之食物與卡路里數值。
- [x] **單筆紀錄刪除**：提供一鍵刪除指定紀錄，同步自動扣減當日熱量。
- [x] **IndexedDB 非同步儲存**：透過 `idb-keyval` 將所有飲食紀錄保存於瀏覽器本機，重新整理頁面資料絕不遺失。
- [x] **Mount Guard 骨架屏守衛**：透過客戶端 `hasMounted` 狀態延遲載入資料庫，徹底杜絕 Next.js SSR 水合不一致 (Hydration Mismatch) 警告。

### 2. P1 (體驗核心功能) — 已完成驗收
- [x] **總攝取熱量大字體呈現**：醒目展示已攝取卡路里總額，採用 Inter 負字距排印 (`tracking-tight`)。
- [x] **每日目標熱量設定**：預設 2000 kcal，支援行內直接點擊切換為微型表單即時修改，並持久化保存至 IndexedDB。
- [x] **可視化進度條**：進度條寬度隨已攝取熱量動態延伸，上限平滑約束為 100%。
- [x] **健康與超標雙色反饋**：未超標時呈現健康綠色 (`bg-success` / `#10b981`)，超標時自動轉為警戒紅色 (`bg-danger`) 並明確標示超標額度。
- [x] **全域游標與無障礙互動**：全域按鈕與連結統一配置 `cursor: pointer`，禁用狀態呈現 `cursor: not-allowed`。

### 3. P2 (功能擴充) — 已完成驗收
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

### 4. 佈局架構與 App-Shell 體驗 — 已完成驗收
- [x] **全域原生 React Context (`CaloProvider`)**：
  - 零第三方狀態庫（恪守 `docs/AI_RULES.md` 禁止 Redux/Zustand 之防線）。
  - 將 IndexedDB 資料流與操作集中管理，全站任何頁面與元件皆可透過 `useCalo()` 調用。
- [x] **全站根佈局分離 (`Header` / `Footer`)**：提升至 `app/layout.tsx`，達成跨頁面統一風格。
- [x] **App-Shell 100dvh 視窗高度鎖定**：
  - 外層配置 `h-dvh max-h-dvh overflow-hidden`，徹底杜絕外層整頁滾軸。
  - 頂部 Header 與底部 Footer 標註 `shrink-0`，永遠穩固貼在螢幕最頂端與最底端。
- [x] **清單自適應內部獨立垂直滾軸**：
  - 飲食紀錄清單佔滿剩餘高度 (`flex-1 min-h-0`)，內部列表獨立滾動 (`overflow-y-auto`)。
  - 不論是 0 筆、3 筆還是 50 筆紀錄，頁面結構始終緊湊，Footer 絕不被推擠出螢幕。
- [x] **齒輪設定彈窗 (`SettingsModal`)**：將備份匯出與還原收納於右上角齒輪彈窗，徹底釋放主畫面。
- [x] **獨立 `/privacy` 隱私權政策頁**：宣示本機優先、零遠端資料庫、零數據傳輸之隱私承諾，支援新分頁開啟。
- [x] **虛擬鍵盤彈出 (Virtual Keyboard Resizing) 優化**：依 Next.js 16 官方規範於 `app/layout.tsx` 導出 `viewport` 物件，配置 `interactiveWidget: "resizes-content"`，避免手機鍵盤彈起壓縮擠扁 Header。
- [x] **iOS 底部動態橫條避讓 (Safe Area Insets)**：啟用 `viewportFit: "cover"` 並於外層與 Footer 整合 `env(safe-area-inset-bottom)`，確保 iPhone Home Indicator 小白條不遮擋點擊。

### 5. Cal.com 現代 SaaS 設計美學 — 已完成驗收
- [x] **`button-icon-circular` 規範**：Header 右上角齒輪重構為 36 × 36px 完美正圓 (`rounded-full`)、1px 細線框 (`border border-border`) 與細描邊向量圖示 (`stroke-[1.8]`)。
- [x] **嚴格圓角階梯 (Border Radius Scale)**：
  - 圖示按鈕：`rounded-full` (9999px)
  - 卡片容器：`rounded-xl` (12px)
  - 表單控制項：`rounded-lg` (8px)
- [x] **Cal.com Primary CTA**：主按鈕高 40px (`h-10`)，圓角 8px，曜石黑底白字。
- [x] **Inter 負字距幾何排印**：標題與數字採用 `-0.03em` 負字距 (`tracking-tight`) 與 `font-semibold` (600)，洗鍊俐落。
- [x] **柔和現代微陰影 (Soft Elevation)**：全面採用 `shadow-[0_1px_2px_rgba(0,0,0,0.04)]` 與 `shadow-2xs`。

### 6. 計畫 1：PWA 封裝與品牌視覺識別 — 已完成驗收
- [x] **Web App Manifest 規範實作 (`app/manifest.ts`)**：宣告 `display: "standalone"` 達成獨立無網址列原生體驗、配置曜石黑主題背景色 (`#09090b`)，定義標準 192x192 與 512x512 圖示。
- [x] **全套 PWA 規格圖標資產**：實作 180×180 `apple-touch-icon.png`、192×192 `icon-192.png`、512×512 `icon-512.png` 與幾何向量 `logo.svg`。
- [x] **全域 Favicon 與 Apple Touch Icon 自動關聯 (`app/layout.tsx`)**：透過 `metadata.icons` 綁定無損向量 Tab 圖示與 iOS 桌面專用圖示。
- [x] **Header 品牌標頭 Logo 整合 (`Header.tsx`)**：標題左側置入 32×32px 圓角曜石黑幾何火苗 Logo，支援懸停微縮放互動。

---

## 未來功能擴充評估備忘 (Future Planning Notes)

依據 [docs/PRIORITY.md](docs/PRIORITY.md) 之藍圖規劃，未來在推進新功能時的優先順序：

- **當前下一步核心方向**：
  - ⭐️ **【計畫 2】常用食物快捷標籤 (Quick Chips)**：由 IndexedDB 歷史資料自動挑選高頻前 5 項食物與卡路里，一鍵點擊填入並送出，將速記時間從 3 秒降至 1 秒。
  - ⭐️ **【計畫 3】近 7 日熱量微型趨勢圖 (Micro Trend)**：純 SVG/Tailwind 刻劃 7 日柱狀圖，零外部圖表庫，點擊柱狀圖快速切換該日檢視。
- **依舊嚴格禁止的方向 (P3 防線)**：
  - ❌ 引入外部雲端資料庫（Supabase、Firebase 等）。
  - ❌ 使用者帳號登入系統（Auth）。
  - ❌ i18n 多國語系動態切換。
  - ❌ 三大營養素（蛋白質/脂肪/碳水）複雜計算。
