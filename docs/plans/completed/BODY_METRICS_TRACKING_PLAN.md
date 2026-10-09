# 身體數據追蹤擴充規劃書 (Body Metrics Tracking Plan)
> **狀態**：✅ 已驗收完成 (Completed)  
> **建立日期**：2026-09-17  
> **完成日期**：2026-09-19  
> **適用專案**：CaloLite (Next.js 16 / React 19 / Tailwind 4)  
> **設計規範遵循**：[`docs/DESIGN.md`](../../DESIGN.md) (Cal.com SaaS 設計系統) 與 [`.kiro/steering/ui-ux.md`](../../.kiro/steering/ui-ux.md)

---

## 1. 產品核心訴求與邊界守則

本規劃書旨在為 CaloLite 擴充「每日體重與腰圍紀錄（Body Metrics）」功能。與核心熱量赤字計算相輔相成，作為驗證減脂/增肌成果之客觀指標。

### 核心防線 (Guiding Principles)
1. **極致速記原則**：
   - 每日至多記錄 1 次體重或腰圍（以當日日期 `metric_YYYY-MM-DD` 為唯一鍵值），禁止高頻打卡干擾。
2. **選填非強迫機制**：
   - 預設於 `SettingsModal` 內提供開關控制（未啟用時首頁零干擾、不佔用任何排版高度）。
3. **維護 100dvh App-Shell**：
   - 不增加額外的全域滾動條，趨勢呈現以既有圖表內建 Tab 切換（熱量赤字 / 體重走勢 / 腰圍變化）。
4. **Zero CLS 零高度抖動**：
   - 全維度圖表外框規格全面鎖定為 `h-[268px]`，切換時外框像素完全靜止。

---

## 2. 資料模型設計 (Data Schema)

獨立於飲食紀錄（`CaloEntry`）之外，在 IndexedDB 建立專屬 Store，確保職責單一：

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

export interface BodyMetricsSettings {
  trackWeight: boolean;       // 是否啟用體重追蹤
  trackWaist: boolean;        // 是否啟用腰圍追蹤
  initialWeightKg?: number;   // 初始體重
  targetWeightKg?: number;    // 目標體重
  initialWaistCm?: number;    // 初始腰圍
  targetWaistCm?: number;     // 目標腰圍
}
```

---

## 3. 跨裝置備份與同步整合 (BackupPayload v2)

身體數據與飲食紀錄打包於同一 Snapshot 中同步與備份：

```typescript
export interface CaloBackupPayloadV2 {
  version: 2;
  updatedAt: number;
  entries: CaloEntry[];          // 飲食紀錄清單
  targetCalories: number;        // 目標熱量
  userProfile?: UserProfile;     // TDEE 身體素質設定
  metrics: BodyMetricEntry[];    // 身體指標歷史清單
  metricSettings: BodyMetricsSettings; // 指標開關與目標設定
}
```

### 雙向 LWW 合併優勢
- 雙向備份還原與未來雲端同步時，透過單一 Payload 一次處理飲食與體態變化。
- 相同之 ID 聯集與 LWW (Last-Write-Wins) 演算法，任一裝置補填昨日體重皆能自動融合。

---

## 4. 前端元件與互動設計 (UI & UX)

### 4.1 SettingsModal 設定開關
- 於設定彈窗新增「身體指標追蹤」手風琴區塊。
- 具備立體邊框高對比 Toggle 開關（「啟用體重追蹤」、「啟用腰圍追蹤」）。
- 提供目標體重與腰圍配置。

### 4.2 首頁每日 1 次極簡速記框 (`MetricQuickInput`)
- 位於首頁熱量輸入表單下方，僅在啟用時渲染。
- 當日已記錄時呈現簡潔膠囊徽章，點擊鉛筆圖示即時展開編輯。
- 僅記錄其中一項時呈現淺色引導膠囊（如 `[+ 體重]`），點擊直接切入編輯並自動聚焦。
- 支援 Enter 快捷送出，5 秒內完成體態速記。

### 4.3 趨勢分析全維度折線走勢 (週 / 月 / 年)
- **週趨勢 (`MicroTrend`)**：
  - 頂部 Tab：`[熱量赤字] | [體重走勢] | [腰圍變化]`。
  - 體重/腰圍採純原生 SVG 折線繪製，呈現週變化（`↓ 0.5 kg`）與目標差距。
- **月趨勢 (`MonthlyBarChart`)**：
  - 支援當月 30 日體態平滑折線圖與目標線，頂部摘要呈現月淨減重/增重。
- **年趨勢 (`YearlyBarChart`)**：
  - 呈現全年 12 個月份的月均折線走勢，頂部高亮展示「年度總減重成果」（`年初 80kg → 最新 75kg · 減重 ↓ 5.0 kg`）。
- **趨勢頁飲食明細內嵌徽章 (`app/trend/page.tsx`)**：
  - 點擊任一日，明細標題右側內嵌展示當日體態徽章（`Scale 68.5kg`、`Ruler 82cm`），不額外佔用獨立橫列。

---

## 5. 模組分層與落地檔案清單

```
next-calo-lite/
├── components/
│   ├── body-metrics/
│   │   ├── metric-quick-input.tsx   # 每日 1 次極簡速記輸入列（100dvh 維護）
│   │   └── metric-trend-chart.tsx   # 體重/腰圍專用原生 SVG 折線走勢圖
│   ├── micro-trend.tsx              # 擴充 Segmented Tabs 與體態走勢
│   ├── trend/
│   │   ├── monthly-bar-chart.tsx    # 月度 30 日體態折線走勢與月統計
│   │   └── yearly-bar-chart.tsx     # 年度 12 個月月均體態折線走勢與年度減重統計
│   └── settings-modal.tsx           # 身體指標開關手風琴與目標設定
├── lib/
│   └── body-metrics.ts              # 資料模型、純 TS 邊界檢驗、均值計算與 LWW 合併
└── components/providers/
    └── calo-provider.tsx            # IndexedDB 存取、狀態管理與 BackupPayload v2
```

---

## 6. 驗收標準 (Definition of Done)

- [x] `SettingsModal` 可自由開關身體數據模組，未開啟前主畫面零干擾、不呈現多餘元素。
- [x] 每日輸入體重與腰圍不超過 5 秒，支援鍵盤 Enter 快捷送出操作。
- [x] 週、月、年三維度趨勢圖平滑切換，外框固定 `h-[268px]`，幾何膠囊切換無閃爍與高度跳動破版現象。
- [x] 備份 Payload 升級為 v2，體重與腰圍資料能與飲食資料一併匯出與完整還原（支援 LWW 雙向合併）。
- [x] 嚴格遵守 `docs/DESIGN.md` 與 `.kiro/steering/ui-ux.md` 之 8px 空間防沾黏、語意化 Token 與階層留白標準。
