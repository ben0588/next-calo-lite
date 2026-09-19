# 身體數據追蹤擴充規劃書 (Body Metrics Tracking Plan)
> **Last updated**：2026-09-19

本規劃書旨在為 CaloLite 擴充「每日體重與腰圍紀錄（Body Metrics）」功能。與核心熱量赤字計算相輔相成，作為驗證減脂/增肌成果之客觀指標。

## 1. 產品邊界守則 (Guiding Principles)

借鑒過往架構決策（拒絕飲水打卡之經驗），本功能嚴格遵守以下防線：
1. **極致速記原則**：
   - 每日至多記錄 1 次體重或腰圍（以當日日期為唯一鍵值），禁止高頻打卡干擾。
2. **選填非強迫機制**：
   - 預設於 `SettingsModal` 內提供開關控制（未啟用時主畫面零干擾、不佔用排版高度）。
3. **維護 100dvh App-Shell**：
   - 不增加額外的全域滾動條，趨勢呈現以主畫面既有 7 日圖表內建 Tab 切換（熱量 / 體重 / 腰圍）。

## 2. 資料模型設計 (Data Schema)

獨立於飲食紀錄（`CaloEntry`）之外，在 IndexedDB 建立專屬 Store 或 Key，確保職責單一：

```typescript
export interface BodyMetricEntry {
  id: string;          // 格式：'metric_YYYY-MM-DD'（每日唯一）
  date: string;        // 'YYYY-MM-DD'
  weightKg?: number;   // 體重 (kg)，精確至小數點後 1 位
  waistCm?: number;    // 腰圍 (cm)，精確至小數點後 1 位
  note?: string;       // 選填簡短備註（如晨起空腹）
  updatedAt: number;   // 毫秒時間戳記（用於 LWW 合併）
  deletedAt?: number;  // 軟刪除標記（防止跨裝置復活）
}
```

## 3. 跨裝置同步整合架構

依據方案 A（個人同步金鑰）規範，身體數據與飲食紀錄打包於同一 Snapshot 中同步：

```typescript
// 雲端 Payload 整合結構
export interface SyncPayload {
  version: number;
  updatedAt: number;
  entries: CaloEntry[];          // 飲食紀錄清單
  metrics: BodyMetricEntry[];   // 身體指標清單
}
```

### 同步合併優勢
- 雙向同步時透過一次 HTTP 呼叫同時處理飲食與體態變化。
- 相同之 ID 聯集與 LWW (Last-Write-Wins) 演算法，任一裝置補填昨日體重皆能自動無痛融合。

## 4. 使用者介面互動 (UI & UX)

### SettingsModal 設定開關
- 於設定彈窗新增「身體指標追蹤」手風琴區塊。
- 包含滑動開關（Toggle）：「啟用體重追蹤」、「啟用腰圍追蹤」。
- 提供當前初始值設定（如初始體重、目標體重）。

### 主畫面趨勢圖狀態切換 (WeeklyTrend)
- 圖表頂部加入極簡 Segmented Tabs：
  - `[ 熱量赤字 ]` | `[ 體重趨勢 ]` | `[ 腰圍變化 ]`
- 切換至體重/腰圍時，繪製平滑折線圖與 7 日均線，直觀呈現體態走勢。

## 5. 模組分層規劃 (實際落地)

依據 [.kiro/steering/frontend.md](../../.kiro/steering/frontend.md) 禁 Zod 規範，驗證與計算以純 TypeScript 與原生 HTML5 約束實作：

```
next-calo-lite/
├── components/
│   ├── body-metrics/
│   │   ├── metric-quick-input.tsx   # 每日 1 次極簡速記輸入列（依開關有條件渲染，維持 100dvh）
│   │   └── metric-trend-chart.tsx   # 體重/腰圍專用 7 日原生 SVG 折線圖
│   ├── micro-trend.tsx              # 擴充 Nav-pill-group Segmented Tabs
│   └── settings-modal.tsx           # 擴充身體指標啟用開關手風琴與備份還原
├── lib/
│   └── body-metrics.ts              # 資料型別、純 TS 邊界檢驗、7 日均值與 LWW 合併演算法
└── components/providers/
    └── calo-provider.tsx            # IndexedDB 存取、狀態管理與 BackupPayload v2
```

## 6. 實作推進時間軸 (Milestone Timeline)

```mermaid
timeline
    title 身體數據追蹤落地時間軸 (已全數完成)
    Phase 1 : 資料層與驗證規範 : 定義 BodyMetricEntry 介面 : 實作 IndexedDB 存取 : 撰寫純 TS 邊界檢驗
    Phase 2 : UI 元件與設定擴充 : SettingsModal 啟用開關 : 每日 1 次極簡速記框 : 整合 100dvh 排版
    Phase 3 : 趨勢圖表與數據洞察 : 擴充 MicroTrend Nav-pill-group : 體重/腰圍折線繪製 : 計算週變化率
    Phase 4 : 資料備份與同步整合 : 升級 BackupPayload v2 : 實作雙向 LWW 合併 : 匯出與還原相容
```

---

## 附錄：驗收標準 (Definition of Done)

- [x] `SettingsModal` 可自由開關身體數據模組，未開啟前主畫面零干擾、不呈現多餘元素。
- [x] 每日輸入體重與腰圍不超過 5 秒，支援鍵盤 Enter 快捷送出操作。
- [x] 趨勢圖平滑切換，Nav-pill-group 幾何膠囊切換無閃爍與高度跳動破版現象。
- [x] 備份 Payload 升級為 v2，體重與腰圍資料能與飲食資料一併匯出與完整還原（支援 LWW 雙向合併）。
