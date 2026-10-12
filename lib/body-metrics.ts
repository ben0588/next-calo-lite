// 身體指標資料模型與驗證工具 (純 TypeScript 實作，遵循 frontend.md 與 quality.md 規範)

export interface BodyMetricEntry {
  id: string; // 格式：'metric_YYYY-MM-DD'（每日唯一）
  date: string; // 'YYYY-MM-DD'
  weightKg?: number; // 體重 (kg)，精確至小數點後 1 位
  waistCm?: number; // 腰圍 (cm)，精確至小數點後 1 位
  note?: string; // 選填簡短備註（如晨起空腹）
  updatedAt: number; // 毫秒時間戳記（用於 LWW 合併）
  deletedAt?: number; // 軟刪除標記（防止跨裝置復活）
}

export interface BodyMetricsSettings {
  trackWeight: boolean; // 是否啟用體重追蹤 (預設 false)
  trackWaist: boolean; // 是否啟用腰圍追蹤 (預設 false)
  initialWeightKg?: number; // 初始體重 (kg)
  targetWeightKg?: number; // 目標體重 (kg)
}

export const DEFAULT_BODY_METRICS_SETTINGS: BodyMetricsSettings = {
  trackWeight: false,
  trackWaist: false,
};

// 體重合理範圍常數 (kg)
export const MIN_WEIGHT_KG = 20;
export const MAX_WEIGHT_KG = 300;

// 腰圍合理範圍常數 (cm)
export const MIN_WAIST_CM = 30;
export const MAX_WAIST_CM = 200;

// 驗證體重數值是否合法
export function isValidWeight(val: unknown): val is number {
  if (typeof val !== "number" || isNaN(val)) {
    return false;
  }
  return val >= MIN_WEIGHT_KG && val <= MAX_WEIGHT_KG;
}

// 驗證腰圍數值是否合法
export function isValidWaist(val: unknown): val is number {
  if (typeof val !== "number" || isNaN(val)) {
    return false;
  }
  return val >= MIN_WAIST_CM && val <= MAX_WAIST_CM;
}

// 格式化數字至小數點第 1 位
export function roundToOneDecimal(val: number): number {
  return Math.round(val * 10) / 10;
}

// 根據 Date 物件或時間戳取得 YYYY-MM-DD
export function formatMetricDate(dateInput: Date | number): string {
  const d = typeof dateInput === "number" ? new Date(dateInput) : dateInput;
  const year = d.getFullYear();
  const month = (d.getMonth() + 1).toString().padStart(2, "0");
  const day = d.getDate().toString().padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// 產生唯一的 Metric ID
export function generateMetricId(dateStr: string): string {
  return `metric_${dateStr}`;
}

export interface MetricTrendPoint {
  date: string; // YYYY-MM-DD
  dayLabel: string; // 星期簡寫 (例如：日、一...今)
  monthDay: string; // M/D (例如：9/19)
  value?: number; // 當日數值
  isToday: boolean;
}

export interface MetricStats {
  latestValue?: number;
  latestDate?: string;
  weeklyAvg?: number;
  weeklyChange?: number; // 近 7 日最初與最後紀錄之差值 (Δ)
  totalRecords: number;
}

// 計算指定指標在 7 日（或指定天數）的連續數據點與趨勢統計，支援基準錨點日期 (anchorDate)
export function calculateMetricTrendPoints(
  entries: BodyMetricEntry[],
  metricKey: "weightKg" | "waistCm",
  daysCount = 7,
  anchorDate?: Date | number
): { points: MetricTrendPoint[]; stats: MetricStats } {
  const base = anchorDate
    ? typeof anchorDate === "number"
      ? new Date(anchorDate)
      : anchorDate
    : new Date();
  const todayDateStr = formatMetricDate(new Date());

  const activeEntries = entries.filter(function isNotDeleted(e) {
    return !e.deletedAt && typeof e[metricKey] === "number";
  });

  const valueMap = new Map<string, number>();
  for (const entry of activeEntries) {
    const val = entry[metricKey];
    if (typeof val === "number") {
      valueMap.set(entry.date, val);
    }
  }

  const points: MetricTrendPoint[] = [];
  const WEEKDAY_NAMES = ["日", "一", "二", "三", "四", "五", "六"];

  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    const dateStr = formatMetricDate(d);
    const isToday = dateStr === todayDateStr;
    const dayLabel = isToday ? "今" : WEEKDAY_NAMES[d.getDay()];
    const monthDay = `${d.getMonth() + 1}/${d.getDate()}`;
    const value = valueMap.get(dateStr);

    points.push({
      date: dateStr,
      dayLabel,
      monthDay,
      value,
      isToday,
    });
  }

  // 統計數值
  const recordedValues: number[] = [];
  for (const p of points) {
    if (typeof p.value === "number") {
      recordedValues.push(p.value);
    }
  }

  let latestValue: number | undefined;
  let latestDate: string | undefined;

  // 依日期排序尋找在此 7 日週期截止日前最近一筆有效紀錄
  const windowEndDate = points.length > 0 ? points[points.length - 1].date : "";
  const sortedActive = [...activeEntries]
    .filter(function isBeforeOrAtEnd(e) {
      return !windowEndDate || e.date <= windowEndDate;
    })
    .sort(function compare(a, b) {
      return b.date.localeCompare(a.date);
    });

  if (sortedActive.length > 0) {
    latestValue = sortedActive[0][metricKey];
    latestDate = sortedActive[0].date;
  }

  const weeklyAvg =
    recordedValues.length > 0
      ? roundToOneDecimal(
          recordedValues.reduce(function sum(a, b) {
            return a + b;
          }, 0) / recordedValues.length
        )
      : undefined;

  let weeklyChange: number | undefined;
  if (recordedValues.length >= 2) {
    const firstVal = recordedValues[0];
    const lastVal = recordedValues[recordedValues.length - 1];
    weeklyChange = roundToOneDecimal(lastVal - firstVal);
  }

  return {
    points,
    stats: {
      latestValue,
      latestDate,
      weeklyAvg,
      weeklyChange,
      totalRecords: activeEntries.length,
    },
  };
}

// LWW (Last-Write-Wins) 身體數據雙向合併演算法
export function mergeBodyMetrics(
  local: BodyMetricEntry[],
  remote: BodyMetricEntry[]
): BodyMetricEntry[] {
  const mergedMap = new Map<string, BodyMetricEntry>();

  for (const item of local) {
    mergedMap.set(item.id, item);
  }

  for (const item of remote) {
    const existing = mergedMap.get(item.id);
    if (!existing) {
      mergedMap.set(item.id, item);
    } else {
      // 根據毫秒時間戳 LWW 判定
      if (item.updatedAt > existing.updatedAt) {
        mergedMap.set(item.id, item);
      }
    }
  }

  return Array.from(mergedMap.values()).sort(function sortDate(a, b) {
    return b.date.localeCompare(a.date);
  });
}
