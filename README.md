# CaloLite (輕卡日記)

<p align="center">
  <video 
    src="https://github.com/user-attachments/assets/eca06e8e-ee34-4fb8-92f3-504483653f54" 
    controls="controls" 
    muted="muted" 
    playsinline="playsinline" 
    width="100%" 
    style="max-height: 440px; max-width: 100%; border-radius: 12px; border: 1px solid rgba(0, 0, 0, 0.08); box-shadow: 0 8px 30px rgba(0, 0, 0, 0.08);"
  >
  </video>
</p>

<p align="center">
  <a href="https://next-calo-lite.vercel.app" target="_blank" rel="noopener noreferrer">
    <strong>🌐 立即造訪正式版：https://next-calo-lite.vercel.app</strong>
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16.3-black?style=flat-square&logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19-blue?style=flat-square&logo=react" alt="React 19" />
  <img src="https://img.shields.io/badge/TailwindCSS-v4-38bdf8?style=flat-square&logo=tailwindcss" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Storage-Local--First-success?style=flat-square" alt="Local First" />
  <img src="https://img.shields.io/badge/License-PolyForm%20Noncommercial-orange?style=flat-square" alt="License" />
</p>

> **極簡、無負擔的本機優先（Local-First）每日熱量速記 Web App。**  
> 恪守「3 秒內完成記錄」的核心哲學，去除繁雜手續，專注於提供最純粹的熱量管理體驗；同時支援選配的跨裝置無感雲端漫遊。

---

## 1. 專案描述

現代飲食記錄應用程式往往充滿冗長的多層級選單、必須聯網登入、繁複的營養素細項甚至彈窗廣告，讓「記錄飲食」本身成為一件令人疲憊的負擔。

**CaloLite** 應運而生：

- **🍎 Apple HIG 現代生活健康美學**：汲取正統 Apple 現代設計語彙，淡雅羊皮畫布 (`#f5f5f7`) 搭配水潤毛玻璃懸浮卡片 (`backdrop-blur`)、曜石墨黑全圓角膠囊按鈕與 OLED 純黑深色模式。
- **⭕ Apple Activity Ring 雙軸能量圓環儀表**：左側直徑 114px 精密 SVG 漸層圓環，直覺聚焦當日熱量剩餘/超標額度；右側整合蛋白質攝取膠囊與目標行內編輯，激發關閉圓環的健康動力。
- **⚡ 3 秒極限速記與防誤刪體驗**：直覺雙欄輸入（食物名稱 + 熱量 kcal），支援常用標籤一鍵直記 (`+`)、記錄行內編輯、`+1` 再記一筆與刪除 5 秒 Undo 復原。
- **🍗 代謝重置日 (Refeed Day)**：針對週期性減重者提供專屬重置日模式，獨立配置高碳水熱量上限與香檳琥珀金特殊儀表。
- **📈 身體組成與多維度趨勢分析**：支援體重、體脂率、腰圍、骨骼肌率速記，搭配純原生 SVG 零高度抖動走勢圖，提供週、月、年維度的熱量與體態交叉復盤。
- **🔒 本機優先 (Local-First)**：所有紀錄預設完全儲存於瀏覽器本機 IndexedDB，免註冊、零追蹤、離線可用且支援完整 JSON 匯出匯入。
- **☁️ 無感跨裝置雲端漫遊 (Cloud Sync)**：選配 Google / LINE 快速登入，結合 Upstash Redis 與防抖演算法實現秒級雙向同步，零密碼且不蒐集個人機敏資訊；支援隨時一鍵「註銷並刪除雲端帳號」，徹底銷毀所有快照並釋放連線配額，完全尊重使用者被遺忘權。

---

## 2. 操作指南與使用流程

### 💡 日常使用三步曲

1. **極速記上一筆**：首頁直覺輸入「食物名稱」與「熱量 (kcal)」，按下 Enter 即可在 3 秒內完成記錄。
2. **能量閉環確認**：透過首頁 Apple Activity Ring 圓環掌握剩餘額度，隨時掌握熱量與蛋白質攝取進度。
3. **週期趨勢復盤**：切換日期快速補記，或進入「趨勢頁面」檢視週/月/年的熱量收支與體重體脂走勢。

---

### 💻 開發者本機快速上手 (Quick Start)

#### 前置環境
- Node.js `18.18.0` 或更高版本
- npm / pnpm / yarn

#### 執行步驟

```bash
# 1. 複製專案
git clone https://github.com/ben0588/next-calo-lite.git
cd next-calo-lite

# 2. 安裝依賴套件
npm install

# 3. 啟動本機開發伺服器
npm run dev
```

開啟瀏覽器前往 [http://localhost:3000](http://localhost:3000) 即可開始使用！

> 💡 **選配（雲端漫遊功能）**：若需測試 Google / LINE 登入或 Upstash Redis 雲端漫遊，可建立 `.env.local` 並設定相關 OAuth 與 Redis 金鑰；未設定時應用程式將以純本機 Local-First 模式完整運作。

---

## 3. 當前使用技術類型

| 類別 | 技術選型 | 版本 / 規格 | 說明 |
| :--- | :--- | :--- | :--- |
| **框架核心** | Next.js (App Router) | `16.3.4` | Turbopack 現代編譯架構，兼具 SSR 效能與 Client 互動 |
| **前端函式庫** | React | `19.2.8` | React 19 最新架構，嚴格使用 `SubmitEvent` 與原生 Hooks |
| **開發語言** | TypeScript | `^5` | 嚴格型別定義，杜絕隱性 `any` 與執行階段錯誤 |
| **樣式引擎** | Tailwind CSS | `^4` (CSS-first) | Tailwind v4 原生 `@theme inline` 與 Apple 語意 Design Tokens |
| **身分驗證** | Auth.js (NextAuth.js v5) | `^5.0.0-beta.32` | 輕量化 OAuth (Google / LINE)，無狀態安全 JWT Cookie 登入 |
| **雲端儲存/限流** | @upstash/redis & ratelimit | `^1.38.4` / `^2.1.0` | Serverless Redis 跨裝置雙向同步與 API 請求限流 |
| **動態動畫** | Motion (Framer Motion) | `^15.0.4` | GPU 合成動畫、`<MotionConfig reducedMotion="user">` 與 React 19 `<ViewTransition>` |
| **狀態管理** | 原生 React Context | Built-in | 零第三方狀態套件，透過 `CaloProvider` 封裝全域資料流與 Mount Guard |
| **持久化儲存** | idb-keyval (IndexedDB) | `^6.3.0` | 客戶端非同步 Key-Value 本機資料庫 |
| **日期選擇器** | Flatpickr | `^4.6.13` | 封裝核心 Hook，支援繁中語系、單日連點兩下與範圍區間查詢 |
| **向量圖示** | Lucide React | `^1.39.0` | 原生 Tree-shaking，Next.js 16 自動啟用套件導入優化 |

---

## 4. 架構決策與系統思維 (Architecture Decisions & Trade-offs)

CaloLite 在開發初期即恪守「規格驅動開發（Spec-Driven Development）」與「Apple HIG 美學標準」。面對現代飲食記錄產品的繁瑣手續與隱私隱患，專案採取了以下核心架構決策與工程權衡：

### 4.1 系統資料流架構 (System Architecture)

專案採用 **Local-First 優先，雲端無感漫遊為選配** 的雙軌拓撲設計：

```mermaid
flowchart TD
    subgraph 客戶端本機資料流
        UI["使用者介面 (Apple HIG 雙軸圓環 / 3秒速記)"]
        State["全域資料流 (CaloProvider + Mount Guard)"]
        IDB[("IndexedDB (idb-keyval)<br/>本機零延遲讀寫 / 50MB+ 配額")]

        UI -->|同步即時渲染| State
        State -->|非同步持久化| IDB
        IDB -->|初始載入狀態| State
    end

    subgraph 雲端漫遊管線
        Debounce["客戶端防抖排程器 (800ms)"]
        API[["Next.js Serverless API Route<br/>(Upstash Ratelimit 限流防護)"]]
        Redis[("Upstash Serverless Redis<br/>快照儲存 / TTL / 原子銷毀")]

        State -.->|資料變更觸發| Debounce
        Debounce -.->|發送快照| API
        API -.->|原子更新寫入| Redis
        Redis -.->|跨裝置拉取漫遊| State
    end
```

---

### 4.2 四大核心技術抉擇 (The "Why" Behind The Tech Stack)

#### ⚖️ 決策一：為什麼堅持 Local-First (IndexedDB) 而非傳統雲端資料庫？
* **傳統痛點**：主流飲食 App 一律要求強制註冊登入與遠端 DB（PostgreSQL/MongoDB），每次記錄需等待 API Round-trip，在電梯、地下室或網路不穩時體驗直接中斷，且需負擔高額雲端主機開銷。
* **我們的選擇**：**`IndexedDB (idb-keyval)`**。
* **權衡效益**：
  1. **零延遲 (0ms Latency)**：食物輸入即寫入，達成「3 秒內記錄」承諾。
  2. **絕對隱私**：飲食與體態為私密數據，資料預設 100% 留存在使用者端。
  3. **零營運成本**：即使面對高頻造訪，本機儲存對伺服器無任何資料庫運算與頻寬開銷。
  4. **技術細節**：捨棄易阻塞主執行緒且僅 5MB 上限的 `localStorage`，選用支援非同步、結構化物件與超大配額的 IndexedDB。

#### ⚖️ 決策二：為什麼手刻純原生 SVG 圖表，而非引入 Recharts / Chart.js？
* **傳統痛點**：通用圖表套件體積龐大（動輒 100KB+ Bundle Size），且在 Next.js SSR / 水合（Hydration）階段極易因容器高度計算落差導致畫面劇烈抖動（Layout Shift）。
* **我們的選擇**：**純原生 SVG 動態幾何運算（`metric-trend-chart.tsx`）**。
* **權衡效益**：
  1. **極致輕量**：0 第三方圖表套件依賴，顯著節省客戶端 JS 解析與記憶體佔用。
  2. **零高度抖動**：精確控制 SVG `viewBox` 與固定比例，杜絕版面重排。
  3. **Apple Activity Ring 雙軸圓環**：透過原生數學弧度公式計算周長偏移（`strokeDashoffset`），達成極致平滑的能量閉環反饋。

#### ⚖️ 決策三：跨裝置漫遊的無感同步與 GDPR 被遺忘權防線
* **傳統痛點**：傳統同步機制常使用肥大的 WebSocket 常駐連線，耗電且連線維護成本高昂；許多 SaaS 忽視資料徹底抹除機制。
* **我們的選擇**：**`Upstash Serverless Redis` + 防抖管線 + GDPR 完整銷毀機制**。
* **權衡效益**：
  1. **防抖合併請求**：本機頻繁操作時，前端透過 800ms 防抖合併快照，大幅縮減 API 請求頻率，防止浪費雲端配額。
  2. **被遺忘權 (Right to be Forgotten)**：提供一鍵「註銷並刪除雲端帳號」，原子化清除 Redis 上的使用者所有快照與金鑰，徹底實踐 GDPR 規範。

#### ⚖️ 決策四：規格驅動開發 (Spec-Driven Development) 與狀態邊界
* **傳統痛點**：AI 輔助編程容易產生單檔過大、缺乏邊界與狀態混亂的義大利麵代碼。
* **我們的實踐**：**建立完善的 `docs/` 規格體系（Design Tokens、Roadmap、Security Audit）**。
* **權衡效益**：
  - 由人主導架構決策與邊界防守，以 `CaloProvider` 封裝單一真實資料來源（SSOT）。
  - 加入水合防衛機制（Mount Guard），徹底根除 SSR 與 Local-First 客戶端資料不一致的閃爍難題。

---

## 5. 文件索引 (Documentation Index)

專案嚴格依循規格驅動開發，所有架構設計與演進原則均記錄於下列文件：

- [docs/ROADMAP.md](docs/ROADMAP.md)：**產品路線圖與演進藍圖**（四階段開發里程碑、已完成功能矩陣、架構防線）。
- [docs/DESIGN.md](docs/DESIGN.md)：**Apple 設計系統規格**（色盤、字體排印、毛玻璃材質、圓角階梯、按鈕型態）。
- [docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md)：**全端安全審查報告**（OAuth 流程防禦、CSRF/XSS 防護、Redis 限流安全）。
- [docs/CHANGELOG.md](docs/CHANGELOG.md)：**功能演進與歷史版本交付日誌**（完整記錄已交付特性與架構細節）。
- [docs/REMOTION_VIDEO_WORKFLOW.md](docs/REMOTION_VIDEO_WORKFLOW.md)：**Remotion 宣傳片管線指南**（程式化 3D 宣傳片、文案提取、防切邊截圖與影音匯出 SOP）。
- [docs/plans/](docs/plans/)：**架構規劃專區**（`completed/` 已完成、`future/` 待開發、`history/` 歷史封存）。

---

## 6. 資料夾結構 (Directory Structure)

```text
next-calo-lite/
├── app/
│   ├── favicon.ico
│   ├── globals.css                   # Tailwind 4 樣式入口、Apple HIG 語意 Tokens 與深色模式
│   ├── layout.tsx                    # 全站根佈局（App-Shell 視窗鎖定、Header/Footer 常駐）
│   ├── page.tsx                      # 主頁面（雙軸圓環、日期導航、速記表單、獨立滾動清單）
│   ├── api/                          # Next.js API Routes (NextAuth 認證、雲端雙向同步、限流)
│   ├── trend/
│   │   └── page.tsx                  # 多維度趨勢頁面（週/月/年動態切換、URL 狀態同步、體態走勢圖）
│   ├── tdee/
│   │   └── page.tsx                  # 獨立靜態 TDEE / BMR 科學計算機著陸頁（可一鍵套用目標至首頁）
│   └── privacy/
│       └── page.tsx                  # 隱私權政策說明靜態頁（宣告 Local-First 與零伺服器傳輸）
├── components/
│   ├── calorie-progress.tsx          # Apple Activity Ring 雙軸熱量與蛋白質能量儀表
│   ├── date-navigator.tsx            # 一體化日期導航膠囊盒（快捷前後天、今日重置、Flatpickr）
│   ├── settings-modal.tsx            # 設定與雲端備份彈窗（JSON 匯出還原、OAuth 雲端漫遊、體態開關）
│   ├── body-metrics/
│   │   ├── metric-quick-input.tsx    # 每日體態速記膠囊（未填淺色引導、Enter 快捷送出）
│   │   └── metric-trend-chart.tsx    # 純原生 SVG 體態折線走勢圖（週/月/年維度零高度抖動）
│   ├── layout/
│   │   ├── Header.tsx                # 全站頂部標頭（品牌標題、副標題、36px 正圓齒輪設定按鈕）
│   │   └── Footer.tsx                # 全站底部頁尾（極簡版權宣告、另開分頁隱私權政策連結）
│   ├── trend/
│   │   ├── trend-nav-pills.tsx       # 一體化導航翻頁膠囊（週/月/年維度、週期翻頁）
│   │   ├── monthly-bar-chart.tsx     # 月度連續條形圖與 30 日體態折線走勢
│   │   └── yearly-bar-chart.tsx      # 年度 12 個月月均熱量柱狀圖與年度減重總成果
│   └── providers/
│       ├── calo-provider.tsx         # 全域原生 React Context（IndexedDB 讀寫、雲端同步監聽）
│       └── theme-provider.tsx        # 系統／淺色／OLED 深色模式切換與防閃爍狀態管理
├── docs/
│   ├── DESIGN.md                     # Apple 設計系統色彩與毛玻璃尺寸規範
│   ├── ROADMAP.md                    # 產品演進藍圖與里程碑防線
│   ├── CHANGELOG.md                  # 功能演進與歷史版本交付日誌
│   ├── SECURITY_AUDIT.md             # 全端安全架構審查報告
│   ├── REMOTION_VIDEO_WORKFLOW.md    # Remotion 宣傳片自研管線與代碼調研指南
│   └── plans/                        # 各功能規格書 (OAuth 同步、多維度趨勢分析等)
├── hooks/
│   ├── useFlatpickr.ts               # Flatpickr 自訂 Hook（封裝 range 模式、繁中語系）
│   └── useTrendTimeframe.ts          # 趨勢時間跨度與前後週期翻頁狀態管理 Hook
├── lib/
│   ├── body-metrics.ts               # 身體指標純 TS 資料模型與變化率運算
│   └── trend-aggregator.ts           # 週/月/年數據聚合運算函式庫
├── video/                            # 獨立 Remotion 16:9 官方宣傳片專案 (依賴隔離、3D運鏡、MP4匯出)
│   ├── src/                          # Composition 結構與 MainVideo 動畫邏輯
│   ├── public/                       # 宣傳片高解析螢幕截圖與向量資產
│   └── out/                          # 影片渲染輸出 (video.mp4 / video.webm)
├── LICENSE                           # PolyForm Noncommercial 1.0.0 授權協議
├── package.json                      # 專案依賴與腳本設定
└── README.md                         # 專案完整技術手冊
```

---

## 7. 授權協議 (License & Non-Commercial Notice)

本專案採用 **[PolyForm Noncommercial License 1.0.0](LICENSE)** 授權協議發布。

- ✅ **允許範圍**：個人自用、本機架設、技術學習、教育展示與非商業性學術研究。
- ❌ **嚴格禁止商業用途**：未經版權所有者明確書面許可，**嚴格禁止**將本專案原始碼、衍生作品或其任何部分用於任何商業營利行為，包含但不限於：打包販售、提供收費 SaaS/雲端服務、植入營利廣告、或作為付費軟體之一部分。

Copyright (c) 2026 **ben0588** (CaloLite). All Rights Reserved.
