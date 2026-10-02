---
name: tailwindcss-v4
description: 當任務涉及撰寫或重構 Tailwind CSS 類別、樣式系統、globals.css 配置、暗色模式變體或介面元件時呼叫此技能。包含 Tailwind CSS v4 CSS-First、Canonical Classes 與 Breaking Changes 的完整實作規範。
globs: ["app/**/*.tsx", "app/**/*.ts", "components/**/*.tsx", "app/globals.css"]
---

# 技能：Tailwind CSS v4 現代化開發與規範 (Tailwind CSS v4 Standard)

Tailwind CSS v4 採用全新 CSS-First 架構，大量類別命名、尺寸計算與設定方式皆與 v3 存在 Breaking Changes。
撰寫樣式前，必須優先對照 `node_modules/tailwindcss/` 內部檔案（尤其是 `node_modules/tailwindcss/theme.css` 與 `index.css`）確認官方內建 Utility 與 Tokens。

> **觸發時機**：當需要調整 `globals.css`、新增/重構元件樣式、處理主題色與尺寸間距，或消除編輯器 `suggestCanonicalClasses` 建議時，請嚴格依照本規範實作。

---

## 一、CSS-First 核心設定（完全告別 `tailwind.config.js`）

Tailwind v4 不再使用 JavaScript 設定檔，所有配置一律於 CSS 中完成：

### 1. 主題變數宣告 (`@theme`)
```css
@import "tailwindcss";

/* 註冊自訂 Design Tokens 至 Tailwind 核心 */
@theme inline {
  --color-background: var(--color-background);
  --color-foreground: var(--color-foreground);
  --color-card: var(--color-card);
  --color-card-foreground: var(--color-card-foreground);
  --color-muted: var(--color-muted);
  --color-muted-foreground: var(--color-muted-foreground);
  --color-primary: var(--color-primary);
  --color-primary-foreground: var(--color-primary-foreground);
  --color-border: var(--color-border);
}
```

### 2. 自訂變體策略 (`@custom-variant`)
v4 預設的 `dark:` 變體會直接監聽系統 `@media (prefers-color-scheme: dark)`。若需綁定特定屬性（如 `[data-theme="dark"]`）以防止未適配穿透，必須明確宣告：

```css
/* ✅ 正確：自訂受控深色模式變體 */
@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));
```

### 3. 自訂工具類別 (`@utility`)
取代舊版 `@layer utilities`：

```css
/* ✅ 正確 */
@utility glass-card {
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  background-color: var(--color-card);
  border: 1px solid var(--color-border);
}
```

---

## 二、Canonical Classes（標準規範類別與命名升級）

Tailwind CSS v4 與 VS Code IntelliSense 嚴格要求使用標準類別，嚴禁使用存在對應具名 utility 的方括號任意值：

| 屬性分類 | ❌ 舊版或任意值寫法 (Deprecated / Warning) | ✅ v4 Canonical Class | 說明 |
| :--- | :--- | :--- | :--- |
| **漸層方向** | `bg-gradient-to-r` | `bg-linear-to-r` | v4 漸層全面改用 `bg-linear-*` (OKLab 色彩差值) |
| **描邊寬度** | `stroke-[2]` | `stroke-2` | 內建標準數值，杜絕方括號 |
| **描邊寬度** | `stroke-[1]` | `stroke-1` | 內建標準數值 |
| **微像素位移** | `-translate-y-[1px]` | `-translate-y-px` | 1px 內建具名為 `px` |
| **透明度簡寫** | `border-black/[0.08]` | `border-black/8` | 建議優先收斂為語意 `border-border` |
| **懸停透明度** | `hover:bg-black/[0.05]` | `hover:bg-black/5` | 小數百分比簡寫為整數數值 |

---

## 三、尺寸間距（Spacing）小數倍數化原則

在 Tailwind v4 中，Spacing 以 **4px** 為基礎步進單位，並**原生支援小數倍數**，不再需要以 `[...]` 包裹整除像素：

- **計算公式**：`目標像素 ÷ 4 = Spacing 數值`

```tsx
// ❌ 錯誤（觸發 suggestCanonicalClasses 建議）
<div className="w-[114px] h-[114px] min-h-[36px] max-w-[240px] h-[268px]" />

// ✅ 正確（Tailwind v4 標準小數 Spacing）
<div className="w-28.5 h-28.5 min-h-9 max-w-60 h-67" />
```

常見轉換對照表：
- `36px` ➡️ `9` (`min-h-9`, `min-w-9`)
- `52px` ➡️ `13` (`min-h-13`)
- `78px` ➡️ `19.5` (`min-w-19.5`)
- `110px` ➡️ `27.5` (`min-w-27.5`)
- `114px` ➡️ `28.5` (`w-28.5`, `h-28.5`)
- `128px` ➡️ `32` (`max-h-32`)
- `136px` ➡️ `34` (`max-h-34`)
- `220px` ➡️ `55` (`min-h-55`)
- `240px` ➡️ `60` (`max-w-60`)
- `268px` ➡️ `67` (`h-67`)

---

## 四、CaloLite 專屬：語意 Design Tokens 優先約束

依據本專案 `.kiro/steering/frontend.md`，在 JSX 元件中**嚴禁硬編碼調色盤**（如 `bg-zinc-900`、`border-zinc-800`）：

1. **主背景**：一律使用 `bg-background`。
2. **卡片底色**：一律使用 `bg-card`，文字使用 `text-card-foreground`。
3. **輸入框/次級底色**：一律使用 `bg-white` 或 `bg-muted`。
4. **描邊微邊框**：一律使用 `border-border`。
5. **主按鈕**：一律使用 `bg-foreground text-background` 或 `bg-primary text-primary-foreground`。

---

## 五、重複樣式的抽象原則（Component-First vs 嚴禁自訂 CSS Class）

在 React + Tailwind 現代架構中，針對全站重複出現的 UI 結構（例如特定的 Section Title、Icon 組合、卡片排版）：

### 1. 唯一正確的抽象方式：封裝為 React TSX 元件
- 遇到重複出現的標題或圖標規格，應直接在 `components/ui/` 封裝獨立元件（如 `<SectionTitle>` 或 `<PageHeader>`）。
- **優勢**：
  - 維持 **Single Source of Truth**：結構、行為與樣式全在同一 TSX 內。
  - 具備完整 TypeScript 型別防護、可選屬性（如可替換的 `Icon`、`badge`）與 Tree-shaking 最佳化。
  - 未來若要全站調整標題樣式，只需修改該元件單一檔案即可全站生效。

### 2. 嚴禁在 CSS 捏造全域類別與濫用 `@apply`
- ❌ **嚴禁行為**：在 `globals.css` 寫 `.section-title { @apply text-sm font-semibold tracking-tight text-foreground ... }` 來共用樣式。
- **原因**：
  - 樣式邏輯脫離元件層，重回傳統 CSS BEM 與命名地獄。
  - 破壞 Tailwind 的可預測性，容易產生 CSS Specificity（權重衝突），導致傳入額外 className 時無法正常覆蓋。
  - Tailwind 官方核心哲學為 Utility-First，**「React 元件就是最佳的抽象層」**。

### 3. 何時才允許在 CSS 宣告自訂類別？
- 僅限極度純粹、無結構相依且需要跨多種元素複用的**底層視覺特效**（例如需搭配 vendor prefix 的玻璃擬態 `@utility glass-card`、文字漸層遮罩等），而非包含字級、顏色、排版等具體 UI 結構的自造 class。

---

## 六、核對清單 (Pre-Commit Checklist)

在提交任何樣式變更前，務必核對：
- [ ] 漸層是否已使用 `bg-linear-*`？
- [ ] 常用圖示描邊是否為 `stroke-2` 而非 `stroke-[2]`？
- [ ] 尺寸是否已換算為小數 Spacing 而非任意像素方括號？
- [ ] 是否有無意引入的非受控 `dark:` 類別？
- [ ] 重複的標題/圖標/UI 組合是否封裝為 React 元件，而非在 CSS 寫自訂 class 或 `@apply`？
- [ ] 若遇到不確定的 utility，是否已到 `node_modules/tailwindcss/theme.css` 與 `index.css` 進行源碼檢索？

