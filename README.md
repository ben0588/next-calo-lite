# CaloLite (輕卡日記)

> **極簡、無負擔的本機優先（Local-First）每日熱量速記 Web App。**  
> 恪守「3 秒內完成記錄」的核心哲學，去除一切繁瑣的社交、登入、雲端同步與三大營養素計算，專注於提供最純粹的熱量管理體驗。

---

## 1. 專案描述

現代飲食記錄應用程式往往充滿冗長的多層級選單、必須聯網登入、繁複的營養素細項甚至彈窗廣告，讓「記錄飲食」本身成為一件令人疲憊的負擔。

**CaloLite** 應運而生：
- **本機優先 (Local-First)**：所有飲食紀錄與目標設定完全儲存於使用者瀏覽器本機端（IndexedDB），零伺服器資料庫、零隱私外洩風險。
- **三秒速記**：直覺雙欄輸入（食物名稱 + 熱量 kcal），原生 HTML5 表單驗證，Enter 鍵即時記錄。
- **App-Shell 流暢手感**：視窗高度鎖定為 100dvh，頂部標頭與底部頁尾永遠穩固定位，飲食清單自適應內部滾動，徹底杜絕畫面晃動與外部大滾軸。
- **Cal.com 現代設計語彙**：借鑒 Cal.com 現代極簡黑白 SaaS 風格，採用高對比純白底色、曜石黑字體、36px 正圓細線圖示按鈕、Inter 負字距排印與柔和微陰影。

---

## 2. 當前使用技術類型

| 類別 | 技術選型 | 版本 / 規格 | 說明 |
| :--- | :--- | :--- | :--- |
| **框架核心** | Next.js (App Router) | `16.3.4` | 採用 Turbopack 現代編譯架構，兼具 SSR 效能與 Client 互動 |
| **前端函式庫** | React | `19.2.8` | React 19 最新架構，嚴格使用 `SubmitEvent` 與原生 Hooks |
| **開發語言** | TypeScript | `^5` | 嚴格型別定義，杜絕隱性 `any` 與執行階段錯誤 |
| **樣式引擎** | Tailwind CSS | `^4` (CSS-first) | Tailwind v4 原生 `@theme inline` 與語意化 Design Tokens |
| **狀態管理** | 原生 React Context | Built-in | 零第三方套件，透過 `CaloProvider` 封裝全域資料流與 Mount Guard |
| **持久化儲存** | idb-keyval (IndexedDB) | `^6.3.0` | 客戶端非同步 Key-Value 本機資料庫 |
| **日期選擇器** | Flatpickr | `^4.6.13` | 封裝核心 Hook，支援繁中語系、單日連點兩下與範圍區間查詢 |
| **向量圖示** | Lucide React | `^1.39.0` | 原生 Tree-shaking，Next.js 16 自動啟用套件導入優化 |

---

## 3. 文件索引 (Documentation Index)

專案嚴格依循規格驅動開發，所有決策與設計原則均記錄於下列文件：

- [docs/ROADMAP.md](docs/ROADMAP.md)：**產品路線圖與演進藍圖**（四階段開發里程碑、已完成功能矩陣、架構防線）。
- [docs/DESIGN.md](docs/DESIGN.md)：**Cal.com 設計系統規格**（色盤、字體排印、圓角階梯、按鈕型態、陰影哲學）。
- [docs/AI_RULES.md](docs/AI_RULES.md)：**AI 開發紅線與架構約束**（禁止 Redux/Zustand、禁止硬編碼顏色、全 `function` 宣告原則）。
- [docs/CHANGELOG.md](docs/CHANGELOG.md)：**功能演進與歷史版本交付日誌**（完整記錄已交付特性與架構細節）。
- [docs/plans/](docs/plans/)：**架構規劃專區**（`completed/` 已完成、`future/` 待開發、`history/` 歷史封存）。
- [AGENTS.md](AGENTS.md)：**AI 協作規範與決策工作流指南**（改碼前詢問授權、提供 2~3 方案評估）。

---

## 4. 資料夾結構 (Directory Structure)

```text
next-calo-lite/
├── .kiro/
│   └── steering/
│       ├── terminal-validation.md    # 終端機執行限制規範
│       └── ui-ux.md                  # UI/UX 與 Cal.com SaaS 視覺設計規範 (8px防沾黏、一體化膠囊)
├── app/
│   ├── favicon.ico
│   ├── globals.css                   # Tailwind 4 樣式入口、Cal.com 語意 Tokens 與游標設定
│   ├── layout.tsx                    # 全站根佈局（App-Shell 視窗鎖定、Header/Footer 常駐）
│   ├── page.tsx                      # 主頁面（日期導航、熱量進度條、表單、內部獨立滾動清單）
│   ├── trend/
│   │   └── page.tsx                  # 多維度趨勢頁面（週/月/年動態切換、體態走勢圖、飲食明細）
│   └── privacy/
│       └── page.tsx                  # 隱私權政策說明靜態頁（宣告 Local-First 與零伺服器傳輸）
├── components/
│   ├── calorie-progress.tsx          # P1 目標熱量可視化進度條（支援行內修改目標熱量）
│   ├── date-navigator.tsx            # P2 日期導航器（快捷箭頭、重置今日、Flatpickr 輸入框）
│   ├── settings-modal.tsx            # 設定與資料備份彈窗（一鍵 JSON 匯出與還原檢疫、體態開關）
│   ├── body-metrics/
│   │   ├── metric-quick-input.tsx    # 每日限記 1 次體態速記框（未填淺色膠囊引導、Enter 快捷送出）
│   │   └── metric-trend-chart.tsx    # 純原生 SVG 體態折線走勢圖（週/月/年維度零高度抖動）
│   ├── layout/
│   │   ├── Header.tsx                # 全站頂部標頭（品牌標題、副標題、36px 正圓齒輪設定按鈕）
│   │   └── Footer.tsx                # 全站底部頁尾（極簡版權宣告、另開分頁隱私權政策連結）
│   ├── trend/
│   │   ├── trend-nav-pills.tsx       # 一體化導航翻頁膠囊（週/月/年維度、風格 A 數字格式、週期翻頁）
│   │   ├── monthly-bar-chart.tsx     # 月度連續條形圖與 30 日體態折線走勢
│   │   └── yearly-bar-chart.tsx      # 年度 12 個月月均熱量柱狀圖與年度減重總成果
│   └── providers/
│       └── calo-provider.tsx         # 全域原生 React Context（IndexedDB 讀寫、Mount Guard 守衛、體態狀態）
├── docs/
│   ├── AI_RULES.md                   # 程式碼風格與架構防線
│   ├── DESIGN.md                     # Cal.com 設計系統色彩與尺寸規範
│   ├── ROADMAP.md                    # 產品演進藍圖與里程碑防線
│   ├── CHANGELOG.md                  # 功能演進與歷史版本交付日誌
│   ├── README.md                     # 專案文件導航手冊
│   └── plans/
│       ├── completed/                # 已驗收完成之規劃書 (多維度趨勢分析、身體數據追蹤)
│       ├── future/                   # 待開發功能規劃書 (第三方雲端同步)
│       └── history/                  # 歷史備選方案封存 (Passkey 金鑰配對、初版評估)
├── hooks/
│   ├── useFlatpickr.ts               # Flatpickr 自訂 Hook（封裝 range 模式、繁中語系）
│   └── useTrendTimeframe.ts          # 趨勢時間跨度與前後週期翻頁狀態管理 Hook
├── lib/
│   ├── body-metrics.ts               # 身體指標純 TS 資料模型與變化率運算
│   └── trend-aggregator.ts           # 週/月/年數據聚合運算函式庫
├── AGENTS.md                         # AI 協作規範與決策工作流指南
├── package.json                      # 專案依賴與腳本設定
└── README.md                         # 專案完整技術與架構手冊
```

---

## 5. AI 協作說明與檔案職責表

為確保 AI 助手與開發者協作時的代碼品質與架構一致性，各檔案職責劃分如下：

### 協作行為準則 (AI Golden Rules)

1. **嚴禁主動改碼**：在變更任何程式碼前，必須提出 2–3 種方案、標明對應分層與優缺點，取得使用者明確授權後方可建立實作計畫。
2. **嚴禁代跑終端機指令**：依據 `.kiro/steering/terminal-validation.md`，完成任務後**絕不主動代跑**任何 `npm run *`、`next lint` 或 `next build`，僅提供建議指令交由使用者自行驗證。
3. **函式宣告原則**：元件內部事件處理函式與工具函式，一律使用 `function` 關鍵字宣告，嚴禁寫成箭頭函式賦值。
4. **純語意色彩 Token**：嚴禁在 class 硬編碼 `bg-slate-100` 等原生色，一律使用 `bg-background`、`bg-card`、`bg-muted`、`bg-primary`、`bg-success`、`bg-danger`。
