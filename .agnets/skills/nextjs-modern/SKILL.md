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

## 六、React 19 狀態同步與 Effect 規範 (`react-hooks/set-state-in-effect`)

React 19 嚴格禁止在 `useEffect` 本體中**同步呼叫 `setState`**，以杜絕串聯渲染 (Cascading Renders) 與水合閃爍。

### 1. 外部系統 / 瀏覽器環境訂閱：一律使用 `useSyncExternalStore`

凡涉及瀏覽器視窗、媒體查詢 (`matchMedia`)、PWA Standalone、線上狀態 (`navigator.onLine`) 等外部狀態，**禁止**在 `useEffect` 中讀取並 `setState`，必須使用 `useSyncExternalStore`：

```tsx
// ✅ 正確：透過 useSyncExternalStore 訂閱外部狀態，支援 SSR 安全快照
import { useSyncExternalStore } from "react";

function subscribe(callback: () => void) {
  const mql = window.matchMedia("(display-mode: standalone)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getSnapshot() {
  return window.matchMedia("(display-mode: standalone)").matches;
}

function getServerSnapshot() {
  return false; // SSR 階段保底，避免水合不一致
}

export function useIsStandalone() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

// ❌ 錯誤：在 useEffect 內同步 setState，觸發 ESLint react-hooks/set-state-in-effect
useEffect(() => {
  if (window.matchMedia("(display-mode: standalone)").matches) {
    setIsStandalone(true); // ❌ 禁止！引發 Cascading Render
  }
}, []);
```

### 2. 衍生狀態即時推導（Derived State）

凡可由既有 Props、Store 或 External State 計算出的數值，直接於 Render 階段計算，**嚴禁**開一個 State 在 Effect 裡面同步：

```tsx
// ✅ 正確：直接於 Render 階段推導
const isReady = hasMounted && isConnected;

// ❌ 錯誤：用 Effect 同步衍生狀態
const [isReady, setIsReady] = useState(false);
useEffect(() => {
  setIsReady(hasMounted && isConnected); // ❌ 冗餘渲染
}, [hasMounted, isConnected]);
```

### 3. Effect 的合法使用邊界

`useEffect` 僅允許用於：
1. **向外部系統發起命令**（例如：操作 Canvas、手動綁定第三方程式庫）。
2. **監聽真實非同步原生事件**並於 Callback 中更新 State（例如：`addEventListener("beforeinstallprompt", handler)`、計時器、WebSocket 回呼）。

---

## 七、高風險禁止項目（Guardrails）

| 禁止行為                                           | 原因                                             |
| -------------------------------------------------- | ------------------------------------------------ |
| 在 `page.tsx` / `layout.tsx` 頂層加 `"use server"` | 破壞 Suspense streaming，導致 loading → 404      |
| 將 `redirect()` 放在 try-catch 內                  | next-intl redirect 本身是 throw，會被 catch 吞掉 |
| 在 `"use client"` 檔案直接 import DAL 函式         | 違反 Server/Client 邊界                          |
| 修改或刪除 `proxy.ts`                              | 影響 i18n 路由與路由守衛                         |
| 在 `useEffect` 本體直接同步呼叫 `setState`         | 違反 `react-hooks/set-state-in-effect`，造成 Cascading Renders 與效能耗損 |

