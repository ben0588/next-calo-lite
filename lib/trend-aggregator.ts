import { CaloEntry } from "@/components/providers/calo-provider";

export type TimeframeMode = "week" | "month" | "year";

// 將時間戳轉換為 YYYY-MM-DD
export function formatTimestampToDate(timestamp: number): string {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const day = date.getDate().toString().padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export interface DayBarData {
  dateStr: string;     // YYYY-MM-DD
  dayLabel: string;   // 星期簡寫或日序
  monthDay: string;   // M/D
  calories: number;
  protein: number;
  isOver: boolean;
  isToday: boolean;
  isSelected: boolean;
  isWeekend?: boolean;
}

export interface MonthBarData {
  monthIndex: number;  // 0-11
  monthLabel: string;  // 1月 ~ 12月
  avgCalories: number;
  avgProtein: number;
  activeDaysCount: number;
  totalCalories: number;
  isCurrentMonth: boolean;
  isOver: boolean;
}

export interface TimeframeSummaryStats {
  mode: TimeframeMode;
  periodLabel: string;
  activeDaysCount: number;
  totalDaysInPeriod: number;
  avgCalories: number;
  avgProtein: number;
  totalDiff: number;      // 總赤字/盈餘 (實際 - 目標)
  onTrackDaysCount: number;
  complianceRate: number; // 0 ~ 100
}

const WEEKDAY_NAMES = ["日", "一", "二", "三", "四", "五", "六"];

/**
 * 聚合指定基準日所在週（過去 7 日或當週 7 日）之每日熱量
 */
export function aggregateWeeklyTrend(
  entries: CaloEntry[],
  anchorDate: Date,
  selectedDateStr: string,
  targetCalories: number
): { days: DayBarData[]; stats: TimeframeSummaryStats } {
  const todayStr = formatTimestampToDate(Date.now());
  const caloriesByDate = new Map<string, number>();
  const proteinByDate = new Map<string, number>();

  for (const entry of entries) {
    const d = formatTimestampToDate(entry.createdAt);
    caloriesByDate.set(d, (caloriesByDate.get(d) || 0) + entry.calories);
    if (typeof entry.protein === "number" && entry.protein > 0) {
      proteinByDate.set(d, (proteinByDate.get(d) || 0) + entry.protein);
    }
  }

  const days: DayBarData[] = [];
  let totalActiveCalories = 0;
  let totalActiveProtein = 0;
  let activeDaysCount = 0;
  let onTrackDaysCount = 0;

  // 以 anchorDate 為終點往前取 7 天
  for (let i = 6; i >= 0; i--) {
    const d = new Date(anchorDate);
    d.setDate(anchorDate.getDate() - i);
    const dateStr = formatTimestampToDate(d.getTime());
    const cals = caloriesByDate.get(dateStr) || 0;
    const protein = proteinByDate.get(dateStr) || 0;
    const dayOfWeek = d.getDay();
    const isToday = dateStr === todayStr;

    if (cals > 0) {
      activeDaysCount++;
      totalActiveCalories += cals;
      totalActiveProtein += protein;
      if (cals <= targetCalories) {
        onTrackDaysCount++;
      }
    }

    days.push({
      dateStr,
      dayLabel: isToday ? "今" : WEEKDAY_NAMES[dayOfWeek],
      monthDay: `${d.getMonth() + 1}/${d.getDate()}`,
      calories: cals,
      protein,
      isOver: cals > targetCalories,
      isToday,
      isSelected: dateStr === selectedDateStr,
      isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
    });
  }

  const avgCalories = activeDaysCount > 0 ? Math.round(totalActiveCalories / activeDaysCount) : 0;
  const avgProtein = activeDaysCount > 0 && totalActiveProtein > 0 ? Math.round(totalActiveProtein / activeDaysCount) : 0;
  const targetTotal = targetCalories * activeDaysCount;
  const totalDiff = activeDaysCount > 0 ? totalActiveCalories - targetTotal : 0;
  const complianceRate = activeDaysCount > 0 ? Math.round((onTrackDaysCount / activeDaysCount) * 100) : 0;

  const startD = days[0]?.monthDay || "";
  const endD = days[days.length - 1]?.monthDay || "";

  return {
    days,
    stats: {
      mode: "week",
      periodLabel: `${startD} - ${endD}`,
      activeDaysCount,
      totalDaysInPeriod: 7,
      avgCalories,
      avgProtein,
      totalDiff,
      onTrackDaysCount,
      complianceRate,
    },
  };
}

/**
 * 聚合指定年份與月份（1~12）之全月每日熱量
 */
export function aggregateMonthlyTrend(
  entries: CaloEntry[],
  year: number,
  month: number, // 1 ~ 12
  selectedDateStr: string,
  targetCalories: number
): { days: DayBarData[]; stats: TimeframeSummaryStats } {
  const todayStr = formatTimestampToDate(Date.now());
  const caloriesByDate = new Map<string, number>();
  const proteinByDate = new Map<string, number>();

  for (const entry of entries) {
    const d = formatTimestampToDate(entry.createdAt);
    caloriesByDate.set(d, (caloriesByDate.get(d) || 0) + entry.calories);
    if (typeof entry.protein === "number" && entry.protein > 0) {
      proteinByDate.set(d, (proteinByDate.get(d) || 0) + entry.protein);
    }
  }

  const daysInMonth = new Date(year, month, 0).getDate();
  const days: DayBarData[] = [];
  let totalActiveCalories = 0;
  let totalActiveProtein = 0;
  let activeDaysCount = 0;
  let onTrackDaysCount = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, month - 1, day);
    const dateStr = formatTimestampToDate(d.getTime());
    const cals = caloriesByDate.get(dateStr) || 0;
    const protein = proteinByDate.get(dateStr) || 0;
    const dayOfWeek = d.getDay();
    const isToday = dateStr === todayStr;

    if (cals > 0) {
      activeDaysCount++;
      totalActiveCalories += cals;
      totalActiveProtein += protein;
      if (cals <= targetCalories) {
        onTrackDaysCount++;
      }
    }

    days.push({
      dateStr,
      dayLabel: `${day}`,
      monthDay: `${month}/${day}`,
      calories: cals,
      protein,
      isOver: cals > targetCalories,
      isToday,
      isSelected: dateStr === selectedDateStr,
      isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
    });
  }

  const avgCalories = activeDaysCount > 0 ? Math.round(totalActiveCalories / activeDaysCount) : 0;
  const avgProtein = activeDaysCount > 0 && totalActiveProtein > 0 ? Math.round(totalActiveProtein / activeDaysCount) : 0;
  const targetTotal = targetCalories * activeDaysCount;
  const totalDiff = activeDaysCount > 0 ? totalActiveCalories - targetTotal : 0;
  const complianceRate = activeDaysCount > 0 ? Math.round((onTrackDaysCount / activeDaysCount) * 100) : 0;

  return {
    days,
    stats: {
      mode: "month",
      periodLabel: `${year} 年 ${month} 月`,
      activeDaysCount,
      totalDaysInPeriod: daysInMonth,
      avgCalories,
      avgProtein,
      totalDiff,
      onTrackDaysCount,
      complianceRate,
    },
  };
}

/**
 * 聚合指定年份之 12 個月份的月均數據
 */
export function aggregateYearlyTrend(
  entries: CaloEntry[],
  year: number,
  targetCalories: number
): { months: MonthBarData[]; stats: TimeframeSummaryStats } {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonthIdx = now.getMonth();

  // 12 個月的累加 Map
  const monthData = Array.from({ length: 12 }, () => ({
    totalCalories: 0,
    totalProtein: 0,
    activeDays: new Set<string>(),
    onTrackDaysCount: 0,
  }));

  for (const entry of entries) {
    const d = new Date(entry.createdAt);
    if (d.getFullYear() === year) {
      const mIdx = d.getMonth();
      const dateStr = formatTimestampToDate(entry.createdAt);
      const data = monthData[mIdx];
      data.totalCalories += entry.calories;
      if (typeof entry.protein === "number" && entry.protein > 0) {
        data.totalProtein += entry.protein;
      }
      data.activeDays.add(dateStr);
    }
  }

  // 針對每日熱量做達標判定
  const dailyCalories = new Map<string, number>();
  for (const entry of entries) {
    const d = new Date(entry.createdAt);
    if (d.getFullYear() === year) {
      const dateStr = formatTimestampToDate(entry.createdAt);
      dailyCalories.set(dateStr, (dailyCalories.get(dateStr) || 0) + entry.calories);
    }
  }

  for (const [dateStr, cals] of dailyCalories.entries()) {
    const d = new Date(dateStr);
    const mIdx = d.getMonth();
    if (cals <= targetCalories) {
      monthData[mIdx].onTrackDaysCount++;
    }
  }

  let totalYearActiveDays = 0;
  let totalYearCalories = 0;
  let totalYearProtein = 0;
  let totalYearOnTrackDays = 0;

  const months: MonthBarData[] = monthData.map((m, idx) => {
    const activeDaysCount = m.activeDays.size;
    const avgCalories = activeDaysCount > 0 ? Math.round(m.totalCalories / activeDaysCount) : 0;
    const avgProtein = activeDaysCount > 0 && m.totalProtein > 0 ? Math.round(m.totalProtein / activeDaysCount) : 0;
    const isCurrentMonth = year === currentYear && idx === currentMonthIdx;

    totalYearActiveDays += activeDaysCount;
    totalYearCalories += m.totalCalories;
    totalYearProtein += m.totalProtein;
    totalYearOnTrackDays += m.onTrackDaysCount;

    return {
      monthIndex: idx,
      monthLabel: `${idx + 1}月`,
      avgCalories,
      avgProtein,
      activeDaysCount,
      totalCalories: m.totalCalories,
      isCurrentMonth,
      isOver: avgCalories > targetCalories,
    };
  });

  const yearAvgCalories = totalYearActiveDays > 0 ? Math.round(totalYearCalories / totalYearActiveDays) : 0;
  const yearAvgProtein = totalYearActiveDays > 0 && totalYearProtein > 0 ? Math.round(totalYearProtein / totalYearActiveDays) : 0;
  const targetYearTotal = targetCalories * totalYearActiveDays;
  const totalDiff = totalYearActiveDays > 0 ? totalYearCalories - targetYearTotal : 0;
  const complianceRate = totalYearActiveDays > 0 ? Math.round((totalYearOnTrackDays / totalYearActiveDays) * 100) : 0;

  return {
    months,
    stats: {
      mode: "year",
      periodLabel: `${year} 年度`,
      activeDaysCount: totalYearActiveDays,
      totalDaysInPeriod: 365,
      avgCalories: yearAvgCalories,
      avgProtein: yearAvgProtein,
      totalDiff,
      onTrackDaysCount: totalYearOnTrackDays,
      complianceRate,
    },
  };
}

// ==========================================
// 月度與年度身體指標（體重/腰圍）數據聚合型別與演算法
// ==========================================

export interface MonthMetricDayPoint {
  dateStr: string;       // YYYY-MM-DD
  dayNum: number;        // 1 ~ 31
  monthDay: string;      // M/D
  value?: number;        // 當日體重或腰圍數值
  isToday: boolean;
  isSelected: boolean;
  isWeekend: boolean;
}

export interface MonthMetricStats {
  recordedDays: number;
  totalDays: number;
  startValue?: number;   // 當月第一筆記錄
  latestValue?: number;  // 當月最後一筆記錄
  monthChange?: number;  // 當月淨變化 (latest - start)
  minVal?: number;
  maxVal?: number;
}

/**
 * 聚合指定年份與月份之每日身體指標數據（28~31天走勢）
 */
export function aggregateMonthlyMetricTrend(
  metrics: { date: string; weightKg?: number; waistCm?: number; deletedAt?: number }[],
  metricKey: "weightKg" | "waistCm",
  year: number,
  month: number, // 1 ~ 12
  selectedDateStr: string
): { days: MonthMetricDayPoint[]; stats: MonthMetricStats } {
  const todayStr = formatTimestampToDate(Date.now());
  const metricByDate = new Map<string, number>();

  for (const m of metrics) {
    if (m.deletedAt) continue;
    const val = m[metricKey];
    if (typeof val === "number" && val > 0) {
      metricByDate.set(m.date, val);
    }
  }

  const daysInMonth = new Date(year, month, 0).getDate();
  const days: MonthMetricDayPoint[] = [];
  const recordedValues: number[] = [];
  let firstVal: number | undefined;
  let lastVal: number | undefined;

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, month - 1, day);
    const dateStr = formatTimestampToDate(d.getTime());
    const val = metricByDate.get(dateStr);
    const dayOfWeek = d.getDay();
    const isToday = dateStr === todayStr;

    if (typeof val === "number") {
      recordedValues.push(val);
      if (firstVal === undefined) firstVal = val;
      lastVal = val;
    }

    days.push({
      dateStr,
      dayNum: day,
      monthDay: `${month}/${day}`,
      value: val,
      isToday,
      isSelected: dateStr === selectedDateStr,
      isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
    });
  }

  const monthChange =
    firstVal !== undefined && lastVal !== undefined
      ? Math.round((lastVal - firstVal) * 10) / 10
      : undefined;

  const minVal = recordedValues.length > 0 ? Math.min(...recordedValues) : undefined;
  const maxVal = recordedValues.length > 0 ? Math.max(...recordedValues) : undefined;

  return {
    days,
    stats: {
      recordedDays: recordedValues.length,
      totalDays: daysInMonth,
      startValue: firstVal,
      latestValue: lastVal,
      monthChange,
      minVal,
      maxVal,
    },
  };
}

export interface YearMetricMonthPoint {
  monthIndex: number;    // 0 ~ 11
  monthLabel: string;    // 1月 ~ 12月
  avgValue?: number;     // 當月平均體重或腰圍
  latestValue?: number;  // 當月末最新值
  recordedDays: number;
  isCurrentMonth: boolean;
}

export interface YearMetricStats {
  recordedDays: number;
  startValue?: number;   // 全年最早一筆
  latestValue?: number;  // 全年最新一筆
  yearChange?: number;   // 全年總減重/總變化 (latest - start)
  minVal?: number;
  maxVal?: number;
}

/**
 * 聚合指定年份之 12 個月份月均身體指標與年度總成果
 */
export function aggregateYearlyMetricTrend(
  metrics: { date: string; weightKg?: number; waistCm?: number; deletedAt?: number }[],
  metricKey: "weightKg" | "waistCm",
  year: number
): { months: YearMetricMonthPoint[]; stats: YearMetricStats } {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonthIdx = now.getMonth();

  const monthSums = Array.from({ length: 12 }, () => ({
    sum: 0,
    count: 0,
    lastVal: undefined as number | undefined,
  }));

  const validMetrics = metrics
    .filter((m) => {
      if (m.deletedAt) return false;
      const val = m[metricKey];
      return typeof val === "number" && val > 0;
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  let earliestYearVal: number | undefined;
  let latestYearVal: number | undefined;

  for (const m of validMetrics) {
    const [yStr, mStr] = m.date.split("-");
    const y = parseInt(yStr, 10);
    const mIdx = parseInt(mStr, 10) - 1;
    const val = m[metricKey] as number;

    if (y === year && mIdx >= 0 && mIdx < 12) {
      if (earliestYearVal === undefined) earliestYearVal = val;
      latestYearVal = val;

      const data = monthSums[mIdx];
      data.sum += val;
      data.count += 1;
      data.lastVal = val;
    }
  }

  const months: YearMetricMonthPoint[] = monthSums.map((data, idx) => {
    const avg = data.count > 0 ? Math.round((data.sum / data.count) * 10) / 10 : undefined;
    return {
      monthIndex: idx,
      monthLabel: `${idx + 1}月`,
      avgValue: avg,
      latestValue: data.lastVal,
      recordedDays: data.count,
      isCurrentMonth: year === currentYear && idx === currentMonthIdx,
    };
  });

  const totalRecordedDays = monthSums.reduce((acc, cur) => acc + cur.count, 0);
  const yearChange =
    earliestYearVal !== undefined && latestYearVal !== undefined
      ? Math.round((latestYearVal - earliestYearVal) * 10) / 10
      : undefined;

  const allAvgs = months.map((m) => m.avgValue).filter((v): v is number => typeof v === "number");
  const minVal = allAvgs.length > 0 ? Math.min(...allAvgs) : undefined;
  const maxVal = allAvgs.length > 0 ? Math.max(...allAvgs) : undefined;

  return {
    months,
    stats: {
      recordedDays: totalRecordedDays,
      startValue: earliestYearVal,
      latestValue: latestYearVal,
      yearChange,
      minVal,
      maxVal,
    },
  };
}

