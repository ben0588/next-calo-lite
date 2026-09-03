# AI 協作開發規範 (AI_RULES)

你現在是 CaloLite (輕卡日記) 的協同開發助手。在產生或重構代碼時，必須嚴格遵守以下限制：

## 1. 專案定位與功能範圍
- 本專案為「極簡單頁個人熱量速記工具」，專注於快速記錄與低負擔。
- 請勿主動加入或建議：i18n 多國語言、主題切換元件、使用者登入驗證、三大營養素拆解、Supabase 雲端串接。
- 若使用者的提問涉及 P3 級別的裝飾性功能，請主動提醒其違背極簡原則。

## 2. 技術棧與套件限制
- 框架：Next.js 16 (App Router) + React 19 + TypeScript。
- 樣式：Tailwind CSS（使用語意化 Token：bg-background, bg-card, text-foreground, bg-primary 等）。
- 儲存：使用 `idb-keyval` 操作 IndexedDB，嚴禁引入 Redux、Zustand、Pinia 等狀態管理套件。
- 表單驗證：使用原生 HTML5 驗證或簡易函式判斷，禁止引入 React Hook Form 或 Zod。

## 3. 代碼風格約定
- **函式宣告原則**：React 元件內部的所有事件處理函式（Event Handlers）與輔助函式，一律使用 `function` 關鍵字宣告，嚴禁宣告成 `const handleClick = () => {}`。
- **水合保護**：涉及 IndexedDB 或瀏覽器 Storage 的讀取，必須透過 Mount Guard (`hasMounted`) 實作骨架屏，徹底杜絕 Next.js SSR 水合不一致警告。
- **純 Tailwind 優先**：禁止在 CSS 檔內撰寫 `.button`、`.navbar-link` 等自訂 class，所有樣式直接在 JSX 內透過 Utility Classes 組合。

## 4. 色彩與樣式規範 (Design Tokens)
本專案在 `globals.css` 定義了語意化 CSS Tokens，嚴禁在 JSX 中硬編碼 Tailwind 原生調色盤（如 slate-*, zinc-*, gray-*, emerald-*, red-* 等）。
所有元件產出必須嚴格使用以下映射 class：

| UI 區域 / 用途 | 嚴禁使用的寫法 (❌) | 一律使用的語意 Class (✅) |
| :--- | :--- | :--- |
| **頁面主背景 / 畫布** | `bg-slate-50`, `bg-zinc-950` | `bg-background` |
| **主文字 / 標題** | `text-slate-900`, `text-zinc-100` | `text-foreground` |
| **卡片 / 清單項目背景** | `bg-white`, `bg-zinc-900` | `bg-card` |
| **卡片內部文字** | `text-slate-800` | `text-card-foreground` |
| **輸入框底色 / 次要標籤** | `bg-slate-100`, `bg-zinc-800` | `bg-muted` |
| **說明文字 / 單位 / 時間** | `text-slate-400`, `text-gray-500` | `text-muted-foreground` |
| **品牌主色 (按鈕、強調標題)** | `bg-emerald-600`, `text-emerald-500` | `bg-primary`, `text-primary` |
| **主色按鈕上的文字** | `text-white` | `text-primary-foreground` |
| **所有邊框 / 分隔線** | `border-slate-200`, `border-zinc-800` | `border-border` |
| **危險操作 (刪除按鈕 / 超標)** | `text-red-500`, `bg-rose-600` | `text-danger`, `bg-danger` |
| **健康進度條 (未超標進度)** | `bg-emerald-500`, `text-green-500` | `bg-success`, `text-success` |