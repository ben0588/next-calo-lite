# CaloLite 功能文件撰寫指南 (Spec Guide)

> **Last updated**：2026-09-19

<details>
<summary>CHANGELOG</summary>

-   2026.09.19 依照 CaloLite 單一消費者 PWA App 實際架構全面重構，移除原多平台後台系統中不適用的欄位規範（多語系、資料庫型別、Flatpickr 選擇器等），改為 CaloLite 適用的 IndexedDB Key 命名、TypeScript 型別規範與 Local-First 資料設計原則

</details>

## 定位

`docs/spec/` 是功能規劃書的存放位置。描述「功能要做什麼」、「欄位規範是什麼」、「操作流程是什麼」。

不放：程式碼現況分析、逆向盤點結果、execution log、架構決策記錄 (ADR)。

## 目錄結構

```text
docs/spec/
├── index.md              ← 全功能模組索引（從這裡找功能）
├── guide.md              ← 本文件（撰寫規範）
├── diet/                 ← 飲食速記：速記、目標、快捷標籤、日期導航、蛋白質
├── calculator/           ← TDEE / BMR 試算助手
├── body-metrics/         ← 身體指標追蹤：體重、腰圍
├── trend/                ← 多維度趨勢分析：週/月/年、下鑽、指標卡
├── data/                 ← 資料備份與還原 (JSON, v2 格式)
├── sync/                 ← 跨裝置同步（OAuth + Upstash Redis，規劃中）
└── legal/                ← 法規頁面（/terms 服務條款、/privacy 隱私政策）
```

## 資料儲存規範（IndexedDB Key 命名）

CaloLite 以 IndexedDB + `idb-keyval` 作為唯一本機儲存層。Key 命名規範如下：

| 資料類型 | IndexedDB Key | 說明 |
| -------- | ------------- | ---- |
| 全量飲食記錄 | `calo_lite_all_entries` | `CaloEntry[]` 陣列序列化 |
| 使用者個人設定（TDEE 參數） | `calo_lite_user_profile` | `UserProfile` 物件 |
| 每日熱量目標 | `calo_lite_daily_target` | `number` |
| 身體指標記錄 | `calo_lite_body_metrics` | `BodyMetricEntry[]` 陣列序列化 |
| 身體指標開關設定 | `calo_lite_body_metrics_settings` | `MetricSettings` 物件 |

## TypeScript 型別與欄位規範

CaloLite 嚴格遵守「原生 TypeScript + 原生 HTML5 約束」規範，**禁止使用 Zod、React Hook Form** 等外部驗證庫。

### 數值欄位

| 欄位類型 | TypeScript 型別 | HTML5 約束 | 說明 |
| -------- | --------------- | ---------- | ---- |
| 熱量 (kcal) | `number` | `min="1" max="10000" step="1"` | 整數，防禦異常值 |
| 蛋白質 (g) | `number \| undefined` | `min="0" max="500" step="0.1"` | 選填，支援小數點後 1 位 (0.1g) |
| 體重 (kg) | `number \| undefined` | `min="20" max="300" step="0.1"` | 選填，保留一位小數 |
| 腰圍 (cm) | `number \| undefined` | `min="40" max="200" step="0.1"` | 選填，保留一位小數 |

### 時間欄位

-   所有時間均儲存為 ISO 字串 (`createdAt: string`) 或 UTC 毫秒時間戳 (`updatedAt: number`)。
-   LWW（Last-Write-Wins）合併仲裁以 `updatedAt` 毫秒時間戳為準，數值越大越優先。

### 軟刪除 (Soft Delete) 規範

-   刪除時標記 `deletedAt: number = Date.now()`，不立即物理清除。
-   垃圾回收（GC）：飲食記錄超過 30 天、身體指標超過 90 天的 `deletedAt` 記錄由本地端物理清除。

## 文件結構

### 層級設計

1. **模組總覽** — `{module}/index.md`
   - 模組定位與功能清單
   - 功能子頁索引（連到各規格頁）

2. **功能規格頁** — `{module}/{功能}.md`
   - 單一功能的詳細規格
   - 欄位、驗證、操作流程、驗收條件

### 規格頁內容格式

```markdown
# {功能名稱}

> **Last updated**：YYYY-MM-DD

## 概述

{一句話描述這個功能的目的與主要行為}

## 欄位與驗證

| 欄位 | 型別 | HTML5 約束 | 說明 |
| ---- | ---- | ---------- | ---- |

## 操作流程

### 成功情況

{描述正常操作的流程與結果}

### 失敗情況

{列出可能的失敗情況與錯誤提示}

## 備註

{可選：特殊說明、限制條件、相關依賴、IndexedDB Key 影響等}
```

## 與其他文件的關係

| 文件 | 定位 | 存放位置 |
| ---- | ---- | -------- |
| **功能規格** | 功能規劃：需求、欄位、操作流程 | `docs/spec/{module}/` |
| **交付歷史** | 已完成功能的完整架構細節與驗收記錄 | [`docs/CHANGELOG.md`](../CHANGELOG.md) |
| **產品藍圖** | 開發階段規劃與驗收標準 (DoD) | [`docs/ROADMAP.md`](../ROADMAP.md) |
| **設計規範** | Apple-design-analysis 美學、設計 Token、元件規格 | [`docs/DESIGN.md`](../DESIGN.md) |
| **架構規劃書** | 技術實作方案（如同步架構、資料模型設計） | [`docs/plans/`](../plans/) |
| **架構決策記錄** | ADR、執行結果、技術定案理由 | [`docs/execution-records/`](../execution-records/) |
| **專案全局** | 技術棧、架構圖、部署、運維 | 根目錄 [`README.md`](../../README.md) |

### 文件更新檢查清單

新增或修改功能時，確認以下文件同步：

-   [ ] `docs/spec/{module}/index.md` — 功能模組總覽
-   [ ] `docs/spec/{module}/{功能}.md` — 欄位、驗證、操作流程
-   [ ] `docs/CHANGELOG.md` — 交付成果記錄
-   [ ] `docs/ROADMAP.md` — 驗收方格勾選

## 撰寫規範

### 文件風格

-   以 PRD 風格撰寫，而非待辦清單
-   假設已確認規格，不用充滿 TODO 和 checkbox
-   特殊或待確認的項目寫在「備註」中，用自然語言表達

### 語氣規範

-   寫「功能應該怎麼做」，不寫「程式碼目前怎麼寫」
-   用「使用者會看到」、「系統應該」等陳述句
-   不用「未確認」、「UNKNOWN」、「目前程式碼」等盤點語氣

### 開發狀態標示

| 狀態 | 說明 |
| ---- | ---- |
| ✅ DONE | 已完成，文件完整 |
| 🚀 WIP | 進行中，文件或開發未完成 |
| 📋 PLANNED | 已規劃，尚未開始開發 |

### 草圖與流程圖

| 類型 | 存放方式 |
| ---- | -------- |
| Wireframe / UI mockup | 外部工具（Draw.io / Figma）；規格文件放 link |
| 頁面導航架構 | 模組 index.md 內嵌 ASCII 樹狀圖 |
| 資料流程圖 | Mermaid 或外部工具；規格文件放 link + 文字摘要 |

規則：

-   不在 repo 存 PNG/SVG/drawio 原始檔
-   外部連結旁必須有文字摘要，不能只放 link
-   目錄結構用 ASCII 文字樹狀圖展示