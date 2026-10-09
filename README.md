# CaloLite (輕卡日記)

<p align="center">
  <img src="public/og-image.png" alt="CaloLite 介面預覽" width="100%" style="border-radius: 12px; border: 1px solid #e5e7eb;" />
</p>

> **極簡、無負擔的本機優先（Local-First）每日熱量速記 Web App。**  
> 恪守「3 秒內完成記錄」的核心哲學，去除繁雜手續，專注於提供最純粹的熱量管理體驗；同時支援選配的跨裝置無感雲端漫遊。

---

## 1. 專案描述

現代飲食記錄應用程式往往充滿冗長的多層級選單、必須聯網登入、繁複的營養素細項甚至彈窗廣告，讓「記錄飲食」本身成為一件令人疲憊的負擔。

**CaloLite** 應運而生：
- **本機優先 (Local-First)**：所有飲食紀錄與目標設定預設完全儲存於使用者瀏覽器本機端（IndexedDB），零強制雲端綁定、零隱私外洩風險。
- **三秒速記**：直覺雙欄輸入（食物名稱 + 熱量 kcal），原生 HTML5 表單驗證，Enter 鍵即時記錄。
- **無縫跨裝置漫遊 (Cloud Sync)**：選配 Google / LINE 快速登入，結合 Upstash Redis 實現雙向防抖漫遊與離線備份，免密碼、不搜集多餘個人資訊。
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
| **身分驗證** | Auth.js (NextAuth.js v5) | `^5.0.0-beta.32` | 輕量化 OAuth (Google / LINE)，無狀態安全 JWT Cookie 登入 |
| **雲端儲存/限流** | @upstash/redis & ratelimit | `^1.38.4` / `^2.1.0` | Serverless Redis 跨裝置雙向同步與 API 請求限流 |
| **動態動畫** | Motion (Framer Motion) | `^14.0.0` | 流暢的彈窗展開與微互動動畫 |
| **狀態管理** | 原生 React Context | Built-in | 零第三方套件，透過 `CaloProvider` 封裝全域資料流與 Mount Guard |
| **持久化儲存** | idb-keyval (IndexedDB) | `^6.3.0` | 客戶端非同步 Key-Value 本機資料庫 |
| **日期選擇器** | Flatpickr | `^4.6.13` | 封裝核心 Hook，支援繁中語系、單日連點兩下與範圍區間查詢 |
| **向量圖示** | Lucide React | `^1.39.0` | 原生 Tree-shaking，Next.js 16 自動啟用套件導入優化 |

---

## 3. 文件索引 (Documentation Index)

專案嚴格依循規格驅動開發，所有架構設計與演進原則均記錄於下列文件：

- [docs/ROADMAP.md](docs/ROADMAP.md)：**產品路線圖與演進藍圖**（四階段開發里程碑、已完成功能矩陣、架構防線）。
- [docs/DESIGN.md](docs/DESIGN.md)：**Cal.com 設計系統規格**（色盤、字體排印、圓角階梯、按鈕型態、陰影哲學）。
- [docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md)：**全端安全審查報告**（OAuth 流程防禦、CSRF/XSS 防護、Redis 限流安全）。
- [docs/CHANGELOG.md](docs/CHANGELOG.md)：**功能演進與歷史版本交付日誌**（完整記錄已交付特性與架構細節）。
- [docs/plans/](docs/plans/)：**架構規劃專區**（`completed/` 已完成、`future/` 待開發、`history/` 歷史封存）。

---

## 4. 資料夾結構 (Directory Structure)

```text
next-calo-lite/
├── app/
│   ├── favicon.ico
│   ├── globals.css                   # Tailwind 4 樣式入口、Cal.com 語意 Tokens 與游標設定
│   ├── layout.tsx                    # 全站根佈局（App-Shell 視窗鎖定、Header/Footer 常駐）
│   ├── page.tsx                      # 主頁面（日期導航、熱量進度條、表單、內部獨立滾動清單）
│   ├── api/                          # Next.js API Routes (NextAuth 認證、雲端雙向同步、限流)
│   ├── trend/
│   │   └── page.tsx                  # 多維度趨勢頁面（週/月/年動態切換、體態走勢圖、飲食明細）
│   └── privacy/
│       └── page.tsx                  # 隱私權政策說明靜態頁（宣告 Local-First 與零伺服器傳輸）
├── components/
│   ├── calorie-progress.tsx          # 目標熱量可視化進度條（支援行內修改目標熱量）
│   ├── date-navigator.tsx            # 日期導航器（快捷箭頭、重置今日、Flatpickr 輸入框）
│   ├── settings-modal.tsx            # 設定與雲端備份彈窗（JSON 匯出還原、OAuth 雲端漫遊、體態開關）
│   ├── body-metrics/
│   │   ├── metric-quick-input.tsx    # 每日體態速記框（未填淺色膠囊引導、Enter 快捷送出）
│   │   └── metric-trend-chart.tsx    # 純原生 SVG 體態折線走勢圖（週/月/年維度零高度抖動）
│   ├── layout/
│   │   ├── Header.tsx                # 全站頂部標頭（品牌標題、副標題、36px 正圓齒輪設定按鈕）
│   │   └── Footer.tsx                # 全站底部頁尾（極簡版權宣告、另開分頁隱私權政策連結）
│   ├── trend/
│   │   ├── trend-nav-pills.tsx       # 一體化導航翻頁膠囊（週/月/年維度、週期翻頁）
│   │   ├── monthly-bar-chart.tsx     # 月度連續條形圖與 30 日體態折線走勢
│   │   └── yearly-bar-chart.tsx      # 年度 12 個月月均熱量柱狀圖與年度減重總成果
│   └── providers/
│       └── calo-provider.tsx         # 全域原生 React Context（IndexedDB 讀寫、雲端同步監聽）
├── docs/
│   ├── DESIGN.md                     # Cal.com 設計系統色彩與尺寸規範
│   ├── ROADMAP.md                    # 產品演進藍圖與里程碑防線
│   ├── CHANGELOG.md                  # 功能演進與歷史版本交付日誌
│   ├── SECURITY_AUDIT.md             # 全端安全架構審查報告
│   └── plans/                        # 各功能規劃書 (OAuth 同步、多維度趨勢分析等)
├── hooks/
│   ├── useFlatpickr.ts               # Flatpickr 自訂 Hook（封裝 range 模式、繁中語系）
│   └── useTrendTimeframe.ts          # 趨勢時間跨度與前後週期翻頁狀態管理 Hook
├── lib/
│   ├── body-metrics.ts               # 身體指標純 TS 資料模型與變化率運算
│   └── trend-aggregator.ts           # 週/月/年數據聚合運算函式庫
├── package.json                      # 專案依賴與腳本設定
└── README.md                         # 專案完整技術與架構手冊
```

