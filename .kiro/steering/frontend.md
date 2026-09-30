---
inclusion: fileMatch
fileMatchPattern: 'components/**/*.tsx|app/**/*.tsx|hooks/**/*.ts'
---

# 前端元件與介面規範 (Frontend)

本專案為「極簡單頁個人熱量速記工具」(CaloLite)，前端開發必須嚴格遵守以下架構與介面美學約束。

## 1. 架構原則與客戶端邊界

- **單頁優先**：核心互動與視圖集中於 `app/page.tsx`，除靜態說明（如 `/privacy`）外禁止任意擴充多層路由。
- **純前端運算**：嚴禁建立 DAL、Repository Factory、Redux/Zustand Store，表單使用原生 HTML5 驗證，禁止引入 React Hook Form 或 Zod。
- **水合防護 (Mount Guard)**：涉及 IndexedDB (`idb-keyval`) 或 LocalStorage 讀取之元件，必須透過 `hasMounted` 旗標實作骨架屏防護，杜絕 SSR 水合不一致警告。

## 2. Cal.com 現代 SaaS 設計美學 (Design Tokens)

嚴禁在 JSX 中硬編碼 Tailwind 原生調色盤（如 `slate-*`, `zinc-*`, `emerald-*`, `red-*` 等），所有元件必須使用 `globals.css` 註冊之語意 Token：

| 用途 | 嚴禁寫法 (❌) | 一律使用語意 Class (✅) |
| :--- | :--- | :--- |
| **主背景 / 畫布** | `bg-slate-50`, `bg-zinc-950` | `bg-background` |
| **主文字 / 標題** | `text-slate-900`, `text-zinc-100` | `text-foreground` |
| **卡片 / 清單項目底色** | `bg-white`, `bg-zinc-900` | `bg-card` |
| **卡片內部主字** | `text-slate-800` | `text-card-foreground` |
| **輸入框底色 / 次級元素** | `bg-slate-100`, `bg-zinc-800` | `bg-muted` |
| **輔助說明 / 單位 / 時間** | `text-slate-400`, `text-gray-500` | `text-muted-foreground` |
| **品牌主色 (高對比按鈕)** | `bg-emerald-600`, `text-emerald-500` | `bg-primary`, `text-primary` |
| **主色按鈕文字** | `text-white` | `text-primary-foreground` |
| **細線邊框 / 分隔線** | `border-slate-200`, `border-zinc-800` | `border-border` |
| **超標警告 / 刪除操作** | `text-red-500`, `bg-rose-600` | `text-danger`, `bg-danger` |
| **健康進度條 (未超標)** | `bg-emerald-500` | `bg-success`, `text-success` |

## 3. 行動端觸控手感與微型膠囊規格 (Mobile Haptics)

- **尺寸規格**：微型膠囊 / 快捷標籤等次級互動元素，高度一律維持於 `h-7` (28px) ~ `h-8` (32px)，水平邊距 `px-2.5` ~ `px-3`，圓角採 `rounded-full`，確保單手好點擊且不擠壓清單高度。
- **微互動反饋**：所有可點擊元素必須具備 `active:scale-95 transition-all`（或 `active:scale-[0.98]`），提供明確按壓收縮感。
- **次級色彩層次**：膠囊預設底色為 `bg-muted/40 text-card-foreground border border-border`，互動時為 `hover:bg-muted`。
- **按鈕形態**：表單內部或附近的非送出按鈕，一律強制指定 `type="button"`，杜絕意外送出空白表單。
- **iOS 輸入框防縮放 (Auto-Zoom)**：為防止 iOS Safari 聚焦小於 16px 輸入框時強制放大 Viewport，全域已於 `globals.css` 配置行動端 `font-size: 16px !important` 保底。

## 4. 全域滾動條工具 (Scrollbar Utility)

- 任何橫向滾動容器（如快捷標籤、日期橫列、微型趨勢圖）一律使用 `globals.css` 之全域原子類別 `no-scrollbar`：
  ```tsx
  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
  ```
- 嚴禁在 JSX 中重複手寫冗長的 Arbitrary Variant。

## 5. 代碼風格與 React 19 規範

- **函式宣告原則**：元件內部所有 Event Handler 與計算輔助函式，一律使用 `function` 關鍵字宣告，嚴禁宣告為 `const handleClick = () => {}`。
- **Ref 安全原則**：嚴格遵循 React 19 與 React Compiler 規範，嚴禁在元件 Render 階段讀取或修改 `ref.current`；非同步回調請於 `useEffect` 內部同步 Ref。
- **Effect 同步禁令 (`react-hooks/set-state-in-effect`)**：嚴禁在 `useEffect` 本體直接同步呼叫 `setState`（引發 Cascading Renders）。外部系統 / 瀏覽器環境檢測（如 `matchMedia`、PWA `standalone`、視窗尺寸等）一律使用 React 19 官方 `useSyncExternalStore` 訂閱；衍生資料直接於 Render 階段即時計算。

## 6. Cal.com 官方圖示與 Icon 規範 (Lucide Icons)

嚴格遵守 `docs/DESIGN.md` 之近單色 (Near-monochrome) 與俐落幾何原則：
- **唯一指定圖示庫**：全站一律使用 `lucide-react`，**嚴格禁止**原生字元符號（如 `↗`、`←`、`▼`）或彩色 Emoji（如 `🛡️`、`⚙️`）。
- **尺寸與線寬階層**：
  - 膠囊按鈕 / 行內微型 Icon：`w-3 h-3` 或 `w-3.5 h-3.5`，線寬一律設定為 `stroke-[1.8]`。
  - 獨立圓形按鈕 Icon (`button-icon-circular`)：36×36px 圓形容器，Icon 為 `w-4.5 h-4.5 stroke-[1.8]`。
- **色彩階層 (Near-monochrome)**：
  - 圖示預設為次級墨水色 `text-muted-foreground`，互動時為 `hover:text-foreground`。
  - 嚴禁使用非語意的雜色；若需功能性選中或主視覺強調，才套用 `bg-primary text-primary-foreground`（Cal.com 經典黑底白字容器）。
