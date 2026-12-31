# CaloLite 設計系統規格書 (Design System v2.0 — Operate Mode)

> **視覺定位：精密健康儀表（Precision Health Instrument）**  
> 本文件為 CaloLite 輕卡日記之唯一權威設計規範，專為每日高頻操作工具（**Operate Mode**）打造。核心目標為「**3 秒極限速記**」、「**零視覺抖動（Zero-Jitter）**」、「**淺／OLED 深色雙主題 WCAG 2.2 AA 實測合規**」與「**克制流暢的物理微互動**」。

---

## 1. 設計哲學與核心原則

1. **Operate 模式優先於行銷裝飾**：不追求花哨漸層或滿版畫報；視覺野心體現在精準的資訊階層、穩定不跳動的容器幾何，以及一眼可讀的能量圓環與赤字數據。
2. **單一主行動原則（One Primary Action Per View）**：每個畫面僅保留一個實心主按鈕（`bg-primary text-primary-foreground`，淺色曜石墨黑／深色潔淨純白全圓角膠囊），其餘操作退居中性次級或文字連結。
3. **文字色與圖形填色分離（Fill vs Text Separation）**：鮮明健康綠（`#30d158`）與琥珀金（`#f59e0b`）僅用於圓環、柱體與進度條填色；所有文字與徽章強制使用實測達 **WCAG 2.2 AA ≥ 4.5:1** 之語意文字色 Token。
4. **零硬編碼色彩禁令**：元件檔內**嚴禁出現** `bg-white`、`bg-black/*`（遮罩除外）、`border-black/*` 或任意散落色票（`sky-*`、`rose-*`、`amber-*`），一律透過 `app/globals.css` 語意 Token 驅動淺／深色模式。
5. **行動優先置中單欄容器**：全站鎖定 `max-w-md` 置中流式 App-Shell，自然垂直捲動（`min-h-dvh overflow-y-auto`），搭配 `html { scrollbar-gutter: stable }` 消除桌機捲軸出現／消失之橫向跳動。

---

## 2. 語意色彩系統（淺色 & OLED 深色實測表）

所有 Token 定義於 [`app/globals.css`](../app/globals.css)（`:root` 淺色 / `[data-theme="dark"]` OLED 深色），並註冊於 Tailwind v4 `@theme inline`。

### 2.1 畫布與表面階梯 (Surfaces & Neutrals)

| Semantic Token | Light (`:root`) | Dark (`[data-theme="dark"]`) | 用途與角色 |
| :--- | :--- | :--- | :--- |
| `--color-background` | `#f5f5f7` | `#000000` | 全站畫布（Apple Parchment / OLED 純黑） |
| `--color-foreground` | `#1d1d1f` (16.66:1) | `#f5f5f7` (16.45:1) | 主標題、正文、核心數值 |
| `--color-card` | `rgba(255, 255, 255, 0.88)` | `rgba(28, 28, 30, 0.82)` | 毛玻璃卡片（搭配 `backdrop-blur`） |
| `--color-card-solid` | `#ffffff` | `#1c1c1e` | 彈窗、下拉選單與日曆實體底（防止底層透字） |
| `--color-surface` | `#ffffff` | `#2c2c2e` | `<input>`、`<select>`、膠囊選中態、次級按鈕 |
| `--color-surface-subtle` | `rgba(0, 0, 0, 0.045)` | `rgba(255, 255, 255, 0.08)` | 膠囊軌道底槽、微型餐別徽章、懸停淡底 |
| `--color-surface-subtle-hover` | `rgba(0, 0, 0, 0.085)` | `rgba(255, 255, 255, 0.14)` | 次級按鈕與膠囊懸停態 |
| `--color-muted` | `#ebebf0` | `#242426` | 資訊條、分頁槽底色 |
| `--color-muted-foreground` | `#636366` (**5.50–5.93:1**) | `#a1a1a6` (**5.42–8.16:1**) | 次要文字、單位、時間戳（禁止再疊透明 `/70`） |

### 2.2 行動、邊界與焦點 (Actions, Borders & Focus)

| Semantic Token | Light | Dark | 實測對比度 / 規範 |
| :--- | :--- | :--- | :--- |
| `--color-primary` / `-foreground` | `#1d1d1f` / `#ffffff` | `#f5f5f7` / `#000000` | 頁面唯一實心主 CTA |
| `--color-accent` / `-foreground` | `#0066cc` (**5.51:1**) / `#ffffff` | `#4da6ff` (**5.45–6.66:1**) / `#000000` | 互動連結、復原操作、修改入口 |
| `--color-border` | `rgba(0, 0, 0, 0.09)` | `rgba(255, 255, 255, 0.12)` | 卡片描邊與分隔線 |
| `--color-input-border` | `#8e8e93` (**3.26:1**) | `#86868b` (**3.85:1**) | 表單輸入框邊界（符合 WCAG 1.4.11 ≥ 3:1） |
| `--color-ring` | `#0066cc` (**5.57:1**) | `#4da6ff` (**5.45:1**) | `:focus-visible` 鍵盤焦點環（≥ 3:1） |

### 2.3 功能狀態語意色 (Status: Text vs Graphic Fill)

| 語意角色 | 文字專用 (`text-*`) | 圖形／圓環填色 (`*-fill`) | 實心按鈕 (`*-solid` / `*-foreground`) |
| :--- | :--- | :--- | :--- |
| **健康達標 / 赤字** | Light `#16793b` (**5.42:1**)<br>Dark `#32d74b` (**8.88:1**) | `#30d158` | — |
| **超標警示 / 危險** | Light `#c92017` (**5.62:1**)<br>Dark `#ff6961` (**6.03:1**) | Light `#ff3b30`<br>Dark `#ff453a` | Light `#c92017` + `#fff` (**5.67:1**)<br>Dark `#dc2626` + `#fff` (**4.83:1**) |
| **代謝重置 (Refeed)** | Light `#9a5b00` (**4.91:1**)<br>Dark `#fbbf24` (**7.74:1**) | `#f59e0b` | Light `#b45309` + `#fff` (**5.02:1**)<br>Dark `#f59e0b` + `#000` (**9.78:1**) |

### 2.4 主題切換與防閃爍機制
- 由 [`components/providers/theme-provider.tsx`](../components/providers/theme-provider.tsx) 管理 `system | light | dark`，持久化於 `localStorage("calo_theme")`，同步設定 `<html data-theme>`、`color-scheme` 與 `<meta name="theme-color">`。
- [`app/layout.tsx`](../app/layout.tsx) `<head>` 內嵌防白屏初始化腳本（Anti-FOUC），於首次繪製前同步套用深淺色主題。
- `app/globals.css` 內建 `[data-theme="dark"] .flatpickr-calendar` 與原生 `<select>` 深色樣式覆寫。

---

## 3. 字體排印與數據規範 (Typography)

- **字型配置**：`Geist`（介面無襯線）＋ `Geist Mono`（數據等寬），由 Next.js 16 建置期自託管，根層套用 `antialiased`。
- **數值防抖規則**：所有動態數字（熱量、蛋白質、體重、腰圍、時間、百分比）必須同時套用 `font-mono tabular-nums`。
- **字級底線**：介面次要文字建議不低於 `11px`–`12px`（停用 `text-3xs`、`text-2xs` 等無效或過小字級）。
- **行動端防自動放大**：`@media (max-width: 768px)` 對可編輯輸入框（排除 `:not([readonly])`、checkbox、radio、range）套用 `font-size: 16px !important`，防止 iOS Safari 聚焦縮放，同時避免 `readOnly` 日期框被撐高。
- **語意標點與標題階層**：載入與占位省略號一律使用標準 `…`；每頁僅有一個語意 `<h1>`（`Header` 品牌名僅於 `/` 為 `<h1>`，子頁改為 `<span>`）。

---

## 4. 圓角、層次與零抖動鎖框規範 (Shapes & Zero-Jitter)

### 4.1 圓角階梯
- **主功能外卡**：`rounded-3xl` (24px) — 首頁能量圓環卡、輸入表單卡、`/tdee/` 計算機卡。
- **一般卡片／彈窗／清單列**：`rounded-2xl` (16px) — 日期列、體態列、飲食清單、Modal 對話框。
- **表單控制項與內嵌小卡**：`rounded-xl` (12px) — `<input>`、`<select>`、手風琴。
- **膠囊按鈕、分頁切換器、標籤 Chip**：`rounded-full` (9999px)。

### 4.2 零抖動（Zero-Jitter）鎖框準則
1. **檢視態 ↔ 編輯態 1:1 鎖高**：
   - `CalorieProgress` 目標熱量列鎖定 `h-8`（行內輸入框與按鈕 `h-7 py-0`）；蛋白質標題列鎖定 `h-5`。
   - `MetricQuickInput` 體態列鎖定 `h-9`（輸入框 `h-8 py-0`）。
2. **切換餐別／分頁 0px 位移**：
   - `QuickChips` 外容器鎖定 `h-14`（標題 `h-4` ＋ 橫向標籤列 `h-9`）。
   - `TrendSummaryCard` 內容區鎖定 `min-h-29`，日期標題槽鎖定 `min-w-28`；週／月／年圖表外框皆鎖定 `h-67`。
   - 所有分頁切換膠囊（主題、餐別、趨勢維度）採等寬 `grid` 或固定 `min-w-*`，避免 `font-semibold` 粗細切換引發水平微抖。
3. **常駐占位防跳動**：表單清空鈕（`RotateCcw`）常駐顯示、空表單時 `disabled` 降透明度，不因輸入第一個字而改變主 CTA 寬度。

---

## 5. 動效工程與跨頁轉場規範 (Motion & View Transitions)

- **統一緩動曲線**：`--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`、`--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`。
- **嚴禁 `transition-all`**：所有 CSS 過渡必須明確列出屬性（如 `transition-[transform,background-color,color] duration-150`）。
- **GPU-Only 合成**：僅對 `transform`、`opacity` 與 `scaleX` 進行動畫（例如蛋白質進度條採 `origin-left` + `scaleX`），禁止動畫 `width` / `height` / `margin`。
- **彈窗與下拉入場**：使用 `app/globals.css` 定義之 `animate-overlay-enter`、`animate-dialog-enter`、`animate-popover-enter`（搭配 `origin-top` / `origin-top-right` 源自觸發點展開），起始縮放不低於 `scale(0.95)`。
- **跨頁原生 View Transition**：透過 [`components/ui/page-transition.tsx`](../components/ui/page-transition.tsx) 包覆各頁根節點（不放於 Layout），搭配 `<Link transitionTypes={["nav-forward" | "nav-back"]}>` 提供 180–210ms 輕量方向過渡，持久 Header / Footer 以 `viewTransitionName` 隔離不閃爍。
- **動態減量無障礙**：根層 `<MotionConfig reducedMotion="user">` ＋ CSS `@media (prefers-reduced-motion: reduce)` 歸零位移與 View Transition 時長，並將圓環呼吸光暈與同步 `animate-ping` 降級為靜態。

---

## 6. 無障礙與操作品質底線 (WCAG 2.2 AA Checklist)

- [x] **焦點可見性**：全域 `:focus-visible` 2px 焦點環（對比 ≥ 3:1），禁止裸寫 `outline-none` 或 `focus-visible:outline-none`。
- [x] **捲動隔離**：所有可捲動 Modal／Drawer 容器皆加 `overscroll-contain`，且保留可視捲軸線索。
- [x] **語意標籤與回饋**：Icon-only 按鈕必填 `aria-label`、裝飾圖示加 `aria-hidden="true"`；動態 Toast 統一置於 `role="status" aria-live="polite"`；刪除飲食提供 5 秒 Undo 復原。
- [x] **全鍵盤操作**：彈窗支援 `Escape` 關閉，SVG 月／年趨勢圖柱體與折線點支援 `tabIndex={0}`、`role="button"` 與 `Enter / Space` 操作。
- [x] **觸控優化**：全域按鈕與連結套用 `touch-action: manipulation` 與 `-webkit-tap-highlight-color: transparent`，行動端數值欄位配置 `inputMode="numeric" | "decimal"`。
