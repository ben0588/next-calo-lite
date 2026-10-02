# AGENTS.md — web-layout-scaffold 專案 AI 協作規範

技術棧：Next.js 16 (App Router) / React 19 / TypeScript 5 / next-intl 4 / Tailwind 4 

## 全域規則

- **語言**：回應、說明、中文註解一律繁體中文 (zh-TW)；檔名、模組名、函式名、技術專有名詞（Next.js、Server Component、Server Action、Schema、DAL 等）保留英文。
- **禁止主動改碼**：涉及程式碼變更前，必須先詢問並取得使用者明確同意。程式碼變動後同步更新對應文件（`docs/**`）。
- **偏好設定必綁雲端同步 (Cloud Sync Protocol)**：凡涉及新增或調整任何使用者偏好設定、目標數值、體態參數、計算模型、排程規則或持久化資料（IndexedDB / LocalStorage），**必須同步接入跨裝置雲端同步機制與手動備份**，嚴禁單機孤立。必須嚴格依據工作區 `.kiro/steering/architecture.md` 規範之 4 大必改檔案清單同步落實。

## Kiro Steering 載入

- 每次新 Session 開始時，必須主動檢查工作區 `.kiro/steering/*.md` 與 user-level `~/.kiro/steering/*.md`，不得只依賴已注入的上下文、Session 快照或未展開的目錄樹判斷 Steering 是否存在。
- 必須讀取各檔 front matter 並依 `inclusion` 套用：`always` 每次載入；`auto` 依 description 語意按需載入；`fileMatch` 僅在符合 `fileMatchPattern` 時載入；`manual` 僅在使用者指定時載入。
- 規則衝突時，工作區 Steering 優先於 user-level Steering；兩者仍須先完成檢查，不得因其中一層已有規則而跳過另一層。
- 若 `.kiro/steering/` 不存在或為空，fallback 讀 `.agents/skills/**/SKILL.md`（`dal-architecture`、`zod-schema`、`nextjs-modern`）取得對應規範。
- 未實際檢查前，不得宣稱某個 Steering、mode 或規則不存在或未啟用；若目錄或檔案無法讀取，必須明確說明無法確認。

## 決策工作流（收到改碼/架構/實作需求時）

禁止立即產生最終程式碼。依序執行：

1. 提出 2–3 種方案，標明各方案對應的分層（Page / Component / Hook / Store / API Route / Server Component）。
2. 每案列出：實作做法、優點、缺點。
3. 給出最推薦方案與理由，並停下詢問「請問您傾向哪一種方案？」等待指示。
