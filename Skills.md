# Skills 技能索引

> **定位**：動態上下文（Dynamic Context）— 按需載入的「選修課程」。
> AI 平時不讀取此類文件，只有遇到對應任務時才會自動拉取對應技能。
>
> **使用漸進式揭露（Progressive Disclosure）**：每個技能先用一行 Meta 描述觸發條件，
> 接著才是完整的實作細節（詳見各技能檔案）。

---

## 技能清單

### 技能 1：Next.js 16 & React 19 現代 App Router 規範

**檔案**：[`.agents/skills/nextjs-modern/SKILL.md`](./.agents/skills/nextjs-modern/SKILL.md)

**觸發描述**：當需要建立或修改 Next.js App Router 的頁面 (page)、路由 (routing)、Layout、Server/Client Components 或 Server Actions 時，請參考以下規範：
- Async Request APIs（`cookies()`, `headers()`, `params`, `searchParams` 全部改為 Promise）
- Explicit Caching（`"use cache"` 指令取代 `cache: "force-cache"`）
- SWR Cache 失效（`revalidateTag(tag, 'max')` 雙參數語法）
- Server Actions 隔離（`"use client"` 禁止直接 import `"use server"` 檔案）
- `middleware.ts` → `proxy.ts` 遷移

---
## AGENTS.md vs Skills 分工說明

| 文件 | 類型 | 載入時機 | 適合放什麼 |
|------|------|---------|-----------|
| `AGENTS.md` | 靜態上下文 | **每次任務都載入** | 全域規則、語系規範、決策流程、絕對禁止項目 |
| `Skills.md` + `.agents/skills/*/SKILL.md` | 動態上下文 | **按需載入** | 具體技術的實作細節、程式碼範例、速查表 |

> **原則**：越短越好放 AGENTS.md；越長、越具體的實作說明放 .agents/skills/*/SKILL.md。
