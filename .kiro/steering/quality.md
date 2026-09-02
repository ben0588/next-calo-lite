---
inclusion: auto
name: quality
description: TypeScript 命名規範、Schema 命名表與高風險禁令。當請求涉及命名新檔案、新型別、新 Schema，或需確認命名慣例與禁止事項時套用。
---

# 程式碼品質規範 (Quality)

## TypeScript 命名規範

| 對象 | 慣例 | 範例 |
| --- | --- | --- |
| 檔名 | kebab-case | `user-profile.ts` |
| 型別 / Interface | PascalCase | `UserProfile` |
| 變數 / 函式 | camelCase | `getUserProfile` |
| 常數 | UPPER_SNAKE_CASE | `MAX_RETRY` |
| React 元件檔 | PascalCase 或 kebab-case（依既有慣例） | `LoginForm.tsx` |

## Schema 命名表

| Schema 名稱 | 用途 |
| --- | --- |
| `XxxxSchema` | 表單 Input 驗證（Action `safeParse` 用） |
| `XxxxPayloadSchema` | 組裝後發送給後端的完整格式 |
| `XxxxDataSchema` | 對應後端回傳的原始資料結構 |
| `XxxxResponseSchema` | 包裹 `{ success: true, data }` 的完整結構 |
| `XxxxResponse` | 從 `XxxxResponseSchema` 推導的 TypeScript 型別 |

## Zod 欄位策略

- **必填**：`z.string()`，不加 `.default()`，讓 parse 失敗早點暴露問題。
- **選填**：`.nullish().default("")`（時間戳、圖片檔名、內容類）。
- **陣列**：`z.array()` 已接受 `[]`，除非可能為 `null` 才處理。

## 高風險禁止項目

- **禁止**在 `page.tsx` / `layout.tsx` 頂層加 `"use server"`（Suspense streaming 異常 → loading 卡 404）。
- **禁止** `redirect()` 放在 try-catch 內（next-intl redirect 是 throw，會被吞掉）。
- **禁止** DAL 層操作 cookie 或執行 redirect。
- **禁止** Action 層直接呼叫 `apiFetch`（一律透過 DAL）。
- **禁止**修改或刪除 `proxy.ts`（影響 i18n 路由與路由守衛）；修改前先讀該檔注釋。
- **禁止**在 `"use client"` 檔直接 import 任何 DAL 函式或後端 API 端點。
