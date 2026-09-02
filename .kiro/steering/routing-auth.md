---
inclusion: fileMatch
fileMatchPattern: 'app/[locale]/**|proxy.ts|components/auth/**'
---

# 路由與權限規範 (Routing & Auth)

## i18n 路由

- 路由結構為 `app/[locale]/**`，locale 由 next-intl 驅動。
- **禁止**修改或刪除 `proxy.ts`（影響 i18n 路由與路由守衛）；修改前**必須先閱讀該檔注釋**。

## redirect 規則

- `redirect()` 為 throw 語意，**禁止**放在 try-catch 內（會被 catch 吞掉）。


## 頁面結構

- 頂層 `page.tsx` / `layout.tsx` **禁止**加 `"use server"`（Suspense streaming 異常 → loading 卡 404）。
- 開新頁流程見 `docs/architecture/new-page-sop.md`。

## 權限元件

- 權限相關 UI 置於 `components/auth/**`；守衛邏輯與 `proxy.ts` 對齊。
