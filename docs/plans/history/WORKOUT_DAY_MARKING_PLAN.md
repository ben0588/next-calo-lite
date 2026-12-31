# 運動標記日功能規劃書 (Workout Day Marking Plan)

> **狀態**：📦 歷史封存 / 已終止 (Archived / Dropped)  
> **建立日期**：2026-10-15  
> **終止日期**：2026-10-21  
> **決策結論**：**放棄實作 (Dropped)**。堅持 CaloLite 專注於「極簡飲食與熱量控制」的核心定位，拒絕健身追蹤帶來的範疇膨脹 (Scope Creep) 與心智負擔；避免運動消耗干擾 TDEE 赤字紀律。若使用者當日有運動備忘需求，使用日誌既有備註或自訂標籤即可滿足。  
> **適用專案**：CaloLite (Next.js 16 / React 19 / Tailwind 4)  
> **設計規範遵循**：[`docs/DESIGN.md`](../../DESIGN.md) (Apple-design-analysis 設計系統) 與 [`.kiro/steering/ui-ux.md`](../../.kiro/steering/ui-ux.md)

---

## 1. 產品核心訴求與邊界守則 (Core Principles & Guardrails)

在飲食熱量管理與體態追蹤過程中，「當日是否運動」曾被考慮作為評估代謝消耗、熱量赤字真實性與重置日（Refeed Day）排程的參考維度。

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

## 2. 封存與終止決策紀錄 (Archival Rationale)

經過 2026-10-21 產品邊界與 UI/UX 深度評估，確認此功能**不予實作並永久封存**，核心考量如下：

1. **防範範疇蔓延 (Scope Creep)**：
   - 記錄運動類型、時間或消耗大卡會讓 CaloLite 逐漸重蹈龐大健身 App 的覆轍，徒增打卡心智負擔，失去「Lite」的核心靈魂。
2. **避免模糊熱量赤字認知**：
   - 運動消耗（Burn kcal）難以精準量化，容易引發「今天有運動就可以多吃」的代償心理，破壞以穩定 TDEE 為基準的飲食控制體系。
3. **穿戴裝置與既有功能已可完美替代**：
   - 現代使用者普遍擁有 Apple Watch、Garmin 等專業穿戴設備，或專屬課表 App；若有簡短備忘需求，使用日誌備註或既有標籤（如 `#重訓`、`#慢跑`）即可滿足，無需為此擴充獨立資料模型與 UI 元件。

---

## 3. 原始資料模型設計草案 (Reference Only)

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
