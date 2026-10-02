# AI 專案目錄結構與 /docs 文件治理建置提示詞手冊 (Scaffold & Governance Prompt)

> 💡 **使用說明**：  
> 當您在建立**新專案**或需要**重構既有專案**時，可直接複製**整份文件內容**（或從下方「給 AI 的執行提示詞」開始）貼給 AI（Claude、Cursor、Antigravity、ChatGPT 等）。  
> AI 將會依據本規範，自動為新專案建立標準目錄、嚴謹的 `/docs` 治理體系，以及 AI Agent 規則設定檔。

---

## 🤖 給 AI 的執行提示詞 (複製此區塊以下給 AI)

```markdown
你現在是專業的軟體架構師與工程治理專家。請為本專案建立或調整「標準專案目錄結構」、「嚴謹的 /docs 文檔治理體系」以及「AI Agent 規範設定檔」。

請依據下列要求進行分析與建置：
1. 檢查目前專案既有結構，保留現有核心程式碼，切勿誤刪商業邏輯。
2. 建立符合標準的目錄樹（包含 /docs 子目錄群與 AI Agent 設定檔）。
3. 建立並補齊所有必要的說明文件、導航手冊 (docs/README.md)、各類範本檔 (ADR, Spec, Execution Record) 以及全域 Agent 規則 (AGENTS.md)。
4. 所有建立的文件均使用繁體中文 (zh-TW)，專有名詞保留英文。

具體架構規範與內容定義如下：
```

---

## 1. 標準目錄結構藍圖 (Project Directory Blueprint)

本專案結構以現代前端/全端專案（如 Next.js App Router / React / Node.js）為標準範本，可依專案類型彈性調整原始碼目錄，但 **`/docs` 體系與 AI Agent 設定體系必須嚴格保持一致**：

```text
├── .agents/                      # 動態技能與 Agent 擴充目錄
│   └── skills/                   # 各類專業技能（按需載入）
│       └── {skill-name}/
│           └── SKILL.md
├── .kiro/                        # Kiro Steering 治理規則目錄
│   └── steering/                 # 自動化規則（包含 front-matter 標籤）
│       ├── quality.md            # 代碼命名與品質防禦
│       ├── frontend.md           # 前端框架與元件原則
│       └── ui-ux.md              # 介面設計規範與手感調校
├── .vscode/                      # 編輯器推薦設定
│   └── settings.json
├── docs/                         # 專案核心文件治理中心（詳見下方說明）
│   ├── README.md                 # 文件導航手冊、職責速查表與協作工作流
│   ├── ROADMAP.md                # 產品路線圖、階段里程碑與 DoD 驗收標準
│   ├── CHANGELOG.md              # 歷史交付成果與版本履歷（已驗收功能）
│   ├── DESIGN.md                 # 介面設計規範 (Tokens, 排印, 色彩, 元件原則)
│   ├── AI_RULES.md               # 專案核心定位、SSOT 單一真相來源與技術禁區
│   ├── plans/                    # 功能與架構規劃書（生命週期管理）
│   │   ├── future/               # 待開發、規劃中的方案
│   │   ├── completed/            # 已實作完成並通過驗收的規劃書
│   │   └── history/              # 歷史備選、廢棄或架構演進草案封存
│   ├── execution-records/        # 實作執行過程紀錄與架構決策 (ADR)
│   │   ├── _template.md          # 執行紀錄範本
│   │   ├── guide.md              # 執行紀錄撰寫規範
│   │   ├── records/              # 日常實作紀錄 (YYYY-MM-DD-{topic}.md)
│   │   └── decisions/            # 重大架構決策記錄 (ADR: 為什麼選 A 不選 B)
│   │       ├── _template.md      # ADR 範本
│   │       └── guide.md          # ADR 撰寫指南
│   ├── spec/                     # 功能規格書庫 (PRD 級別詳細規格)
│   │   ├── index.md              # 全功能規格索引
│   │   ├── guide.md              # 規格書撰寫指南與欄位驗證標準
│   │   └── {module}/             # 各業務模組目錄 (如 auth, data, dashboard 等)
│   │       ├── index.md          # 模組總覽
│   │       └── {feature}.md      # 個別功能詳細規格
│   ├── notes/                    # 開發筆記、底層原理、第三方套件踩坑紀錄
│   └── integrations/             # 外部服務整合指南 (OAuth, Redis, API, SDK)
├── AGENTS.md                     # 全域 AI Agent 協作規範（最高準則）
├── CLAUDE.md                     # 指向 @AGENTS.md 維持單一真相來源
├── Skills.md                     # Skills 技能索引（漸進式揭露說明）
├── README.md                     # 專案全局介紹、技術棧與本地開發指南
├── app/                          # 頁面與路由 (Next.js App Router)
├── components/                   # UI 元件庫 (ui/, layout/, 業務元件)
├── hooks/                        # 自訂 React Hooks
├── lib/                          # 工具函式庫、資料庫客戶端、DAL
├── types/                        # TypeScript 型別定義
└── package.json                  # 依賴設定
```

---

## 2. `/docs` 核心職責與協作工作流規範

### 2.1 文件職責劃分速查表

| 文件 / 目錄 | 核心職責 (Core Responsibility) | 適用閱讀情境 |
| :--- | :--- | :--- |
| **`docs/README.md`** | **文件導航手冊與職責速查表**<br>定義文件目錄劃分、更新流程與導航連結。 | 初次接觸專案、找尋對應文件位置時。 |
| **`docs/ROADMAP.md`** | **產品路線圖與驗收標準 (DoD)**<br>定義開發里程碑、驗收標準 (DoD) 與功能清單矩陣。 | 準備開發新功能、確認規格細節、評估優先級時。 |
| **`docs/CHANGELOG.md`** | **歷史交付成果與版本履歷**<br>記錄已通過驗收並正式落地的功能清單與架構變更。 | 盤點既有功能、確認系統現狀、追蹤演進歷史時。 |
| **`docs/DESIGN.md`** | **介面美學與設計系統規範**<br>定義排印 (Typography)、設計 Token、色彩、圓角與微互動。 | 調整 UI 元件、新增視覺元素、檢查樣式一致性時。 |
| **`docs/AI_RULES.md`** | **AI 協作防線與高風險技術禁令**<br>明定專案核心定位、單一真相來源 (SSOT) 與禁止引入的過度抽象。 | AI 啟動開發、評估技術棧選型與專案邊界時。 |
| **`docs/plans/`** | **架構與功能規劃專區 (Architecture Plans)**<br>• `future/`：待開發規劃<br>• `completed/`：已完成交付<br>• `history/`：歷史方案封存 | 評估新功能架構、檢閱技術實作方案或回溯歷史時。 |
| **`docs/execution-records/`** | **執行過程紀錄與重大架構決策 (ADR)**<br>• `records/`：重大實作過程日誌<br>• `decisions/`：架構決策記錄 (ADR) | 回溯重大決策推導脈絡、查閱技術定案理由時。 |
| **`docs/spec/`** | **功能規格與流程圖庫 (Specifications)**<br>記載全站各模組之詳細規格、欄位驗證、操作流程與邊界合約。 | 查閱特定功能詳細行為、交互邏輯與驗收基準時。 |
| **`docs/notes/`** | **技術整合與個人開發筆記 (Guides & Notes)**<br>記載核心套件底層原理、生命週期、踩坑避雷與開發心得。 | 學習技術細節、回溯套件整合觀念或作為個人筆記時。 |
| **`docs/integrations/`** | **外部服務整合與擴充指南**<br>第三方服務、Webhooks、SDK 串接指引與最佳實踐。 | 串接新服務、更換 API Key 或除錯第三方整合時。 |

---

### 2.2 開發與文檔維護工作流 (Documentation Lifecycle Workflow)

任何新功能或重大變更必須遵行以下閉環流程，確保程式碼與文件同步更新：

```mermaid
graph TD
    A[1. 查閱 docs/ROADMAP.md 與 docs/plans/future/ 確認規格與 DoD] --> B[2. 實作程式碼並進行自我驗證]
    B --> C[3. 完成驗收測試]
    C --> D[4. 在 docs/ROADMAP.md 勾選方格並更新狀態]
    D --> E[5. 將完整功能交付細節記載至 docs/CHANGELOG.md]
    D --> F[6. 將對應規劃書由 plans/future/ 移至 plans/completed/]
    D --> G[7. 若涉及重大技術選型，於 execution-records/decisions/ 增加 ADR]
```

#### 文件更新檢查清單 (Checklist)
功能交付前，請確認已同步完成以下項目：
- [ ] `docs/ROADMAP.md`：驗收狀態更新為 `[x]`
- [ ] `docs/CHANGELOG.md`：新增本次版本交付紀錄
- [ ] `docs/plans/`：規劃書移至 `completed/`（若有規劃書）
- [ ] `docs/spec/`：規格頁面欄位與行為同步更新

---

## 3. AI Agent 核心規範與設定檔內容

### 3.1 根目錄 `AGENTS.md`（最高準則）

```markdown
# AGENTS.md — 專案 AI 協作規範

技術棧：{請在此填寫專案技術棧，例如：Next.js 16 (App Router) / React 19 / TypeScript 5 / Tailwind 4}

## 全域規則

- **語言**：回應、說明、中文註解一律繁體中文 (zh-TW)；檔名、模組名、函式名、技術專有名詞（Next.js、Server Component、Server Action、Schema、DAL 等）保留英文。
- **禁止主動改碼**：涉及程式碼變更前，必須先詢問並取得使用者明確同意。程式碼變動後同步更新對應文件（`docs/**`）。

## Kiro Steering 載入

- 每次新 Session 開始時，必須主動檢查工作區 `.kiro/steering/*.md` 與 user-level `~/.kiro/steering/*.md`，不得只依賴已注入的上下文或快照判斷。
- 必須讀取各檔 front matter 並依 `inclusion` 套用：`always` 每次載入；`auto` 依 description 語意按需載入；`fileMatch` 僅在符合條件時載入；`manual` 僅在使用者指定時載入。
- 規則衝突時，工作區 Steering 優先於 user-level Steering。
- 若 `.kiro/steering/` 不存在或為空，fallback 讀 `.agents/skills/**/SKILL.md`。

## 決策工作流（收到改碼/架構/實作需求時）

禁止立即產生最終程式碼。依序執行：

1. 提出 2–3 種方案，標明各方案對應的分層（Page / Component / Hook / Store / API Route / Server Component）。
2. 每案列出：實作做法、優點、缺點。
3. 給出最推薦方案與理由，並停下詢問「請問您傾向哪一種方案？」等待指示。
```

---

### 3.2 根目錄 `CLAUDE.md`

```markdown
@AGENTS.md
```

---

### 3.3 根目錄 `Skills.md`

```markdown
# Skills 技能索引

> **定位**：動態上下文（Dynamic Context）— 按需載入的「選修課程」。  
> AI 平時不讀取此類文件，只有遇到對應任務時才會自動拉取對應技能。  
> **使用漸進式揭露（Progressive Disclosure）**：每個技能先用一行 Meta 描述觸發條件，接著才是實作細節。

---

## 技能清單

### 技能 1：{核心框架} 現代 App Router 與效能規範
**檔案**：`.agents/skills/{framework}-modern/SKILL.md`  
**觸發條件**：當涉及路由設計、Server/Client Components 邊界、快取策略或資料存取層 (DAL) 時。

### 技能 2：UI/UX 設計規範與微互動手感
**檔案**：`.agents/skills/ui-ux/SKILL.md`  
**觸發條件**：當建立新 UI 元件、調整樣式色彩、設定觸控反饋或處理行動端佈局時。

---

## AGENTS.md vs Skills 分工說明

| 文件 | 類型 | 載入時機 | 適合放什麼 |
| :--- | :--- | :--- | :--- |
| `AGENTS.md` | 靜態上下文 | **每次任務都載入** | 全域規則、語系規範、決策流程、絕對禁止事項 |
| `Skills.md` + `.agents/skills/*/SKILL.md` | 動態上下文 | **按需載入** | 具體技術實作細節、API 範例、速查表 |
```

---

## 4. 關鍵文件範本 (Templates)

### 4.1 架構決策記錄範本 (`docs/execution-records/decisions/_template.md`)

```markdown
# ADR-{編號}：{決策主題}

> **狀態**：{PROPOSED | ACCEPTED | DEPRECATED | SUPERSEDED}  
> **日期**：YYYY-MM-DD  
> **決策者**：{參與者}

## 背景與問題陳述 (Context)
{描述面臨的問題、當前系統狀況與為什麼需要做此架構決策}

## 考慮的備選方案 (Considered Options)
1. **方案 A**：{說明}
2. **方案 B**：{說明}

## 決策結果 (Decision Outcome)
選擇 **方案 X**，理由如下：
- {優勢 1}
- {優勢 2}

## 影響與後續 (Consequences)
- **正面影響**：{...}
- **負面影響 / 權衡代價**：{...}
```

---

### 4.2 執行紀錄範本 (`docs/execution-records/_template.md`)

```markdown
# Execution Record: {主題名稱}

> **日期**：YYYY-MM-DD  
> **狀態**：{COMPLETED | IN_PROGRESS}

## 摘要 (Summary)
{一句話說明本次實作或重構的核心目標}

## 變更檔案清單 (Changes)
- `path/to/file.ts`: {修改內容說明}
- `docs/path/to/doc.md`: {文檔同步更新}

## 實作挑戰與解決方案 (Challenges & Solutions)
{紀錄踩坑過程、未預期的 Bug 與最後的修復方式}

## 規格落地差異 (Differences from Spec)
{若有與原始規格不同的地方，在此說明原因；若無則填「無」}
```

---

### 4.3 功能規格書範本 (`docs/spec/{module}/{feature}.md`)

```markdown
# {功能名稱} 功能規格書

> **Last updated**：YYYY-MM-DD  
> **狀態**：{✅ DONE | 🚀 WIP | 📋 PLANNED}

## 概述
{一句話描述這個功能的目的與主要行為}

## 欄位與驗證規範
| 欄位名稱 | 型別 | 驗證規則 / 約束 | 說明 |
| :--- | :--- | :--- | :--- |
| `id` | string | UUID v4 / Nanoid | 唯一識別碼 |
| `title` | string | 非空，長度 <= 50 | 項目標題 |

## 操作流程
### 正常成功流程
1. 使用者點擊...
2. 系統驗證...
3. 資料寫入並更新介面...

### 異常防禦流程
- 欄位為空時：顯示錯誤提示...
- 網路失敗時：保留本地草稿...

## 備註與限制
- {特殊依賴、極限邊界防禦等}
```

---

## 5. 給 AI 的建置檢查清單 (Verification Checklist for AI)

當 AI 讀取本指示後，必須依序回報：
1. **已建立的目錄清單**：列出建立的資料夾（尤其是 `/docs` 完整樹狀結構）。
2. **已初始化的核心檔案**：列出 `AGENTS.md`、`CLAUDE.md`、`Skills.md`、`docs/README.md` 等。
3. **下一步建議**：向使用者詢問新專案的技術棧細節與產品目標，以便進一步填充 `ROADMAP.md` 與 `AI_RULES.md`。
