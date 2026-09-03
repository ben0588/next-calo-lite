---
name: nextjs-modern
description: 當任務涉及建立或修改 Next.js App Router 的頁面 (page)、路由 (routing)、Layout、Server Components、Client Components 或 Server Actions 時呼叫此技能。包含 Next.js 16 + React 19 全部 Breaking Changes 的實作規範。
globs: ["app/**/*.tsx", "app/**/*.ts", "components/**/*.tsx"]
---

# 技能：Next.js 16 & React 19 現代 App Router 規範

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data.
Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

> **觸發時機**：當需要建立 page、layout、Server/Client Component、Server Action，
> 或處理路由、快取、Middleware 相關任務時，請依照本文件實作。

---

## 一、Async Request APIs（非同步請求 API）

Next.js 16 起，以下 API 全面改為 **Promise**，必須加 `await`：

| API            | 正確用法                                  |
| -------------- | ----------------------------------------- |
| `cookies()`    | `const cookieStore = await cookies()`     |
| `headers()`    | `const headersList = await headers()`     |
| `draftMode()`  | `const { isEnabled } = await draftMode()` |
| `params`       | `const { slug } = await props.params`     |
| `searchParams` | `const { q } = await props.searchParams`  |

```tsx
// ✅ 正確
export default async function Page(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  return <div>{slug}</div>;
}

// ❌ 錯誤（同步存取，Next.js 16 會報錯）
export default function Page({ params }: { params: { slug: string } }) {
  return <div>{params.slug}</div>;
}
```

---

## 二、Explicit Caching（顯式快取）

`cache: "force-cache"` 與 `experimental.ppr` 已棄用，改用 **`"use cache"` 指令**（Opt-in）：

```ts
// ✅ 正確：在需要快取的函式頂部加 "use cache"
async function getSettings() {
  "use cache";
  const res = await fetch("https://api.example.com/settings");
  return res.json();
}

// ❌ 已棄用
const res = await fetch(url, { cache: "force-cache" });
```

---

## 三、SWR Cache 失效（Cache Invalidation）

`revalidateTag(tag)` 單參數已棄用，必須傳第二個 `cacheLife` profile 參數：

```ts
// ✅ 正確
revalidateTag("seo", "max");

// 即時寫入層級的 Action 更新
updateTag("user-profile");

// ❌ 已棄用
revalidateTag("seo");
```

---

## 四、Server Actions 隔離規則（Next.js 16.1+）

在 `"use client"` 檔案中**直接 import `"use server"` 檔案**已被封鎖。

**正確做法**：在 Server Component（page / layout）import Action，再以 **prop 方式**傳入 Client Component：

```tsx
// app/[locale]/login/page.tsx（Server Component）
import { loginAction } from "@/lib/actions/user/login";
import LoginForm from "@/components/form/LoginForm";

export default function LoginPage() {
  return <LoginForm action={loginAction} />;
}

// components/form/LoginForm.tsx（Client Component）
("use client");

type Props = {
  action: (formData: FormData) => Promise<void>;
};

export default function LoginForm({ action }: Props) {
  return <form action={action}>...</form>;
}
```

---

## 五、Middleware → proxy.ts

`middleware.ts` 已重命名為 **`proxy.ts`**，並嚴格執行於 Node.js runtime：

```ts
// proxy.ts（正確）
export { default } from "@/lib/proxy-handler";

// ❌ 禁止修改或刪除 proxy.ts（影響 i18n 路由與路由守衛）
// 修改前必須先閱讀 proxy.ts 頂部的注釋
```

---

## 六、高風險禁止項目（Guardrails）

| 禁止行為                                           | 原因                                             |
| -------------------------------------------------- | ------------------------------------------------ |
| 在 `page.tsx` / `layout.tsx` 頂層加 `"use server"` | 破壞 Suspense streaming，導致 loading → 404      |
| 將 `redirect()` 放在 try-catch 內                  | next-intl redirect 本身是 throw，會被 catch 吞掉 |
| 在 `"use client"` 檔案直接 import DAL 函式         | 違反 Server/Client 邊界                          |
| 修改或刪除 `proxy.ts`                              | 影響 i18n 路由與路由守衛                         |
