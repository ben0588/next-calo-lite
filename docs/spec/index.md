# CaloLite 功能規格索引 (Spec Index)

> **Last updated**：2026-09-20

<details>
<summary>CHANGELOG</summary>

-   2026.09.20 新增 Upstash Redis 官方規格手冊 [`sync/upstash-redis.md`](sync/upstash-redis.md)（500K/月額度、Pipeline 計費認知、Lua 節能與 @upstash/ratelimit 實作範式）。
-   2026.09.20 完成行動端自然流暢捲動架構、Header 水合聯動 animate-pulse 雙態微光、React 19 useSyncExternalStore 外部儲存機制（根除 Hydration Mismatch）、以及 Modal 彈窗小螢幕空間適應優化。
-   2026.09.19 依照 CaloLite 單一消費者 PWA App 實際架構重構，移除原多平台後台系統（Center/Beauty/Sport 等）的平台索引，改為功能模組索引表，並更新「找什麼去哪」對照表

</details>

## 本文件用途

本文件是 `docs/spec/` 的**導航地圖**：想找某功能規格時，先從這裡定位到對應模組資料夾。

要「新增或撰寫」文件的規範與作法，見 [guide.md](guide.md)。

## 功能模組索引

| 模組 | 說明 | 規格文件 | 狀態 |
| ---- | ---- | -------- | ---- |
| 飲食速記 (Diet Entry) | 食物名稱 + 熱量 + 蛋白質 3 秒速記 | [diet/index.md](diet/index.md) | ✅ DONE |
| 每日熱量目標 | 目標設定、進度條、超標提示 | [diet/calorie-target.md](diet/calorie-target.md) | ✅ DONE |
| 快捷標籤 (Quick Chips) | 歷史頻率自動統計，一鍵帶入表單 | [diet/quick-chips.md](diet/quick-chips.md) | ✅ DONE |
| 歷史日期導航 | Flatpickr 日期切換、區間查詢 | [diet/date-navigation.md](diet/date-navigation.md) | ✅ DONE |
| JSON 備份與還原 | 全量資料匯出匯入、v2 備份格式 | [data/backup-restore.md](data/backup-restore.md) | ✅ DONE |
| TDEE / BMR 試算 | Mifflin-St Jeor 公式、活動係數、建議熱量 | [calculator/tdee.md](calculator/tdee.md) | ✅ DONE |
| 蛋白質追蹤 | 可選填蛋白質克數、雙指標聯動 | [diet/protein.md](diet/protein.md) | ✅ DONE |
| 身體指標追蹤 | 每日體重 / 腰圍速記、目標設定 | [body-metrics/index.md](body-metrics/index.md) | ✅ DONE |
| 多維度趨勢 (週/月/年) | 條形圖、折線圖、下鑽、指標卡聯動 | [trend/index.md](trend/index.md) | ✅ DONE |
| 熱量赤字與激勵 | 7 日體脂代謝推估、正向心理學文案 | [trend/deficit-motivation.md](trend/deficit-motivation.md) | ✅ DONE |
| 跨裝置同步 (OAuth+Redis) | Google / LINE 登入、Upstash Redis、限流與規格手冊 | [sync/index.md](sync/index.md)（含 [upstash-redis.md](sync/upstash-redis.md)） | ✅ DONE |
| 使用者條款 /terms | 服務性質、帳號責任、Opt-in 同步說明 | [legal/terms.md](legal/terms.md) | ✅ DONE |
| 隱私權政策 /privacy | 本機優先、第三方服務資料使用說明 | [legal/privacy.md](legal/privacy.md) | ✅ DONE |
| 介面美學與交互規格 | 空間節奏、防抖動 (Zero CLS)、水合骨架屏規範 | [ui-ux.md](ui-ux.md) | ✅ DONE |

> **提示**：`docs/spec/` 下所有功能模組之 Markdown 規格文件已全數建置完成，詳細實作記錄請參閱 [`docs/CHANGELOG.md`](../CHANGELOG.md)。

## 目錄結構

進入某功能模組後，`index.md` 是該模組的功能總覽與頁面索引，詳細規格在各子頁面：

```text
docs/spec/
├── index.md              ← 本文件：功能模組總覽索引
├── guide.md              ← 撰寫規範（從這裡了解如何新增文件）
├── ui-ux.md              ← 介面美學與交互規格（空間、零抖動、骨架屏）
├── diet/                 ← 飲食速記相關
├── calculator/           ← TDEE / BMR 試算
├── body-metrics/         ← 身體指標追蹤
├── trend/                ← 多維度趨勢分析
├── data/                 ← 資料備份與還原
├── sync/                 ← 跨裝置同步（OAuth、Redis 規格、限流）
│   ├── index.md          ← 同步架構與時序規格
│   ├── oauth.md          ← 第三方登入與 Callback 規格
│   └── upstash-redis.md  ← Upstash Redis 官方規格手冊與特殊設定
└── legal/                ← 法規頁面（/terms、/privacy）
```

## 找什麼去哪

`docs/spec/` 只放功能規劃。其他類型的內容在別處，依需求定位：

| 我想找…                              | 去哪                                                                         |
| ----------------------------------- | ---------------------------------------------------------------------------- |
| 某功能的需求／欄位／操作流程         | 本層 `docs/spec/{模組}/`                                                     |
| 已交付功能的完整歷史與架構細節       | [`docs/CHANGELOG.md`](../CHANGELOG.md)                                       |
| 未來規劃與驗收標準 (DoD)             | [`docs/ROADMAP.md`](../ROADMAP.md)                                           |
| 第三方同步實作細節（架構、資料模型） | [`docs/plans/future/SYNC_OAUTH_IMPLEMENTATION_PLAN.md`](../plans/future/SYNC_OAUTH_IMPLEMENTATION_PLAN.md) |
| UI/UX 設計規範與設計 Token           | [`docs/DESIGN.md`](../DESIGN.md)                                             |
| 架構決策紀錄 (ADR)                   | [`docs/execution-records/`](../execution-records/)                           |
| 技術棧、部署、架構全局               | 根目錄 [`README.md`](../../README.md)                                         |
| **要新增或撰寫 spec 文件的規範**     | [guide.md](guide.md)                                                         |