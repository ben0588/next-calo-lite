# 運動標記日功能規劃書 (Workout Day Marking Plan)

> **狀態**：📋 規劃中 (Planned / Backlog)  
> **建立日期**：2026-10-15  
> **目標階段**：第七階段 (Phase 7)  
> **適用專案**：CaloLite (Next.js 16 / React 19 / Tailwind 4)  
> **設計規範遵循**：[`docs/DESIGN.md`](../../DESIGN.md) (Apple-design-analysis 設計系統) 與 [`.kiro/steering/ui-ux.md`](../../.kiro/steering/ui-ux.md)

---

## 1. 產品核心訴求與邊界守則 (Core Principles & Guardrails)

在飲食熱量管理與體態追蹤過程中，「當日是否運動」是評估代謝消耗、熱量赤字真實性與重置日（Refeed Day）排程的重要參考維度。許多使用者在回顧歷史週趨勢或體重波動時，強烈需要知道「哪一天有安排運動」。

### 核心防線 (Guiding Principles)
1. **極致 1 秒打卡，拒絕過度工程**：
   - 堅決不走重型健身 App 路線（❌ 嚴禁記錄組數、次數、重量課表、心率區間或 GPS 軌跡）。
   - 核心僅提供「每日 1 次極簡運動標記」（打卡開關 + 可選簡短類型標籤如重訓/有氧/伸展）。
2. **本機優先 (Local-First) 與向下相容**：
   - 運動標記資料存於 IndexedDB，資料結構向下相容舊版快照，未記錄運動之日期自動保持為空，不引發異常。
3. **App-Shell 與零版面高度抖動 (Zero CLS)**：
   - 整合於既有「首頁身體數據速記列 (`MetricQuickInput`)」或「日期導航微徽章」，未開啟時維持 0 像素高度佔用。
4. **與熱量目標與趨勢聯動**：
   - 於月視圖 (`MonthlyBarChart`)、週走勢 (`MicroTrend`) 與日誌明細中呈現運動微徽章（活力亮橘跑鞋/啞鈴圖示），提供一目了然的飲食與運動交叉視角。

---

## 2. 資料模型設計 (Data Schema)

運動標記以「日期 `YYYY-MM-DD`」為唯一錨點，可整合擴充至既有 `BodyMetricEntry` 或建立輕量 `WorkoutEntry`：

```typescript
export type WorkoutType = "strength" | "cardio" | "mixed" | "other";

export interface WorkoutRecord {
  /** 唯一識別碼，格式：'workout_YYYY-MM-DD' */
  id: string;
  /** 記錄日期 (YYYY-MM-DD) */
  date: string;
  /** 是否有運動 */
  active: boolean;
  /** 運動主要類型 (重訓 / 有氧 / 綜合 / 其他) */
  type?: WorkoutType;
  /** 運動時長 (分鐘，選填) */
  durationMinutes?: number;
  /** 估計消耗熱量 (kcal，選填，作為參考不強行混淆基礎攝取) */
  estimatedBurnKcal?: number;
  /** 簡短備註 (如：胸背訓練 45min、慢跑 5km) */
  note?: string;
  /** 時間戳記（毫秒，用於 LWW 合併） */
  updatedAt: number;
  /** 軟刪除標記 */
  deletedAt?: number;
}
```

### 設定開關 (`SettingsModal`)
```typescript
export interface WorkoutSettings {
  /** 是否啟用運動標記日模組 (預設：false) */
  enabled: boolean;
  /** 預設運動類型 (預設：'strength') */
  defaultType: WorkoutType;
  /** 是否在熱量進度條顯示運動消耗參考 (預設：false) */
  showBurnReference: boolean;
}
```

---

## 3. 前端元件與互動設計 (UI & UX)

### 3.1 首頁極簡打卡微膠囊
- **位置**：整合於 `MetricQuickInput` 體態紀錄列，或於首頁速記框上方提供極簡活力膠囊。
- **互動**：
  - 未打卡狀態：淡色虛線按鈕 `[＋ 運動打卡]`。
  - 已打卡狀態：切換為高質感活力橘膠囊 `[🔥 重訓 45m]` 或 `[🏃 有氧]`，點擊可快速切換或編輯備註。
  - 支援一鍵取消打卡。

### 3.2 趨勢與歷史日曆聯動
- **日期導航列 (`DateNavigator`)**：當日若有運動標記，日期標題旁或右上角呈現 6px 活力橘點。
- **週/月趨勢圖表 (`MonthlyBarChart` & `MicroTrend`)**：
  - 柱狀圖/折線圖 X 軸日期標籤下方，若有運動打卡則標記橘色小圓點或微型圖示。
  - 點選該日檢視飲食流水帳時，頂部摘要列並列呈現 `今日運動：重訓 45 分鐘` 徽章。

---

## 4. 跨裝置備份與雲端同步整合

- 升級 `CaloBackupPayload` 為向下相容結構，將 `workouts?: WorkoutRecord[]` 與 `workoutSettings?: WorkoutSettings` 納入備份匯出與還原。
- Upstash Redis 雲端漫遊管道零成本擴充，透過 800ms 防抖自動合併同步至遠端。

---

## 5. 驗收標準 (Definition of Done)

- [ ] 設定彈窗可自由開關「運動標記日」模組，預設關閉且首頁 100% 零版面干擾。
- [ ] 啟用後可在首頁 2 秒內完成當日運動標記。
- [ ] 歷史翻頁時，運動標記能正確依據日期自動切換展示。
- [ ] 趨勢頁面圖表與明細清單能清楚辨識運動日。
- [ ] JSON 備份匯出、匯入與雲端同步全鏈路驗證無誤。
