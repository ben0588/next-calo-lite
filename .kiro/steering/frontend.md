---
inclusion: fileMatch
fileMatchPattern: 'components/**/*.tsx|app/**/*.tsx'
---

# 前端元件規範 (Frontend)

## Server / Client 邊界

- 預設 Server Component；需互動、事件、hook 時才加 `"use client"`。
- **禁止**在 `"use client"` 檔直接 import 任何 DAL 函式或後端 API 端點。
- **禁止**在 `page.tsx` / `layout.tsx` 頂層加 `"use server"`。

## 元件使用

- 共用元件優先取用 `components/common`、`components/form`；用法見 `docs/architecture/component-dictionary.md`。
- 樣式用 Tailwind 4；className 合併用 `clsx` / `tailwind-merge`。
- 表單用 `react-hook-form` + `@hookform/resolvers` + Zod。

## 多語系

- 文案一律走 next-intl，不硬編中文字串於元件；鍵命名見 `docs/spec/guide.md` 多語系約定。

## 資料取得

- 頁面資料在 Server Component 透過 `lib/dal/**` 讀取，向下以 props 傳遞。
