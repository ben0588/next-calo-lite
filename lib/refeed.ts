/**
 * 代謝重置日 (Refeed Day) 純函式計算與工具模組
 *
 * 實證營養學依據：
 * 1. MATADOR 臨床試驗 (Byrne et al., 2017, Int J Obes / Nature)：間歇性維持熱量飲食休息保留靜止代謝率，減脂率高出 33%
 * 2. 瘦素 (Leptin) 與能量消耗調控 (Dirlewanger et al., 2000, Am J Clin Nutr / PubMed PMID: 11063440)：短期高碳水化合物回補促進瘦素分泌與能量消耗
 */

export interface RefeedSettings {
  /** 是否啟用代謝重置日機制 */
  enabled: boolean;
  /** 循環週期天數（建議 5 ~ 14 天，預設 7 天） */
  intervalDays: number;
  /** 循環起算基準日 (YYYY-MM-DD) */
  startDate: string;
  /** 當無 TDEE 資料時的自訂追加熱量 (預設 400 kcal) */
  customExtraCalories: number;
}

export const DEFAULT_REFEED_SETTINGS: RefeedSettings = {
  enabled: false,
  intervalDays: 7,
  startDate: "",
  customExtraCalories: 400,
};

/**
 * 取得當前本地 YYYY-MM-DD 字串
 */
export function getLocalDateString(d: Date = new Date()): string {
  const year = d.getFullYear();
  const month = (d.getMonth() + 1).toString().padStart(2, "0");
  const day = d.getDate().toString().padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * 計算兩個 YYYY-MM-DD 日期之間相差的日曆天數 (d2 - d1)
 */
export function getCalendarDayDiff(dateStr1: string, dateStr2: string): number {
  if (!dateStr1 || !dateStr2) return 0;
  const [y1, m1, d1] = dateStr1.split("-").map(Number);
  const [y2, m2, d2] = dateStr2.split("-").map(Number);
  if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return 0;

  const utc1 = Date.UTC(y1, m1 - 1, d1);
  const utc2 = Date.UTC(y2, m2 - 1, d2);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((utc2 - utc1) / msPerDay);
}

/**
 * 判定指定日期是否為代謝重置日 (Refeed Day)
 */
export function checkIsRefeedDate(
  targetDateStr: string,
  settings: RefeedSettings | null | undefined
): boolean {
  if (!settings || !settings.enabled) {
    return false;
  }

  const interval = Math.max(1, settings.intervalDays || 7);
  const baseDate = settings.startDate || getLocalDateString();
  const diff = getCalendarDayDiff(baseDate, targetDateStr);

  // 只要與基準日相差天數為 interval 的整數倍，即為重置日
  return diff % interval === 0;
}

/**
 * 計算指定日期的有效目標熱量
 * - 若非重置日，回傳原本的 baseTarget
 * - 若為重置日：
 *   - 優先吃回 TDEE（維持熱量，赤字歸零不長脂）
 *   - 若尚未計算 TDEE，則回傳 baseTarget + customExtraCalories
 */
export function calculateEffectiveTarget(
  targetDateStr: string,
  baseTarget: number,
  tdee: number | null | undefined,
  settings: RefeedSettings | null | undefined
): { target: number; isRefeed: boolean; tdeeAnchored: boolean } {
  const isRefeed = checkIsRefeedDate(targetDateStr, settings);

  if (!isRefeed) {
    return { target: baseTarget, isRefeed: false, tdeeAnchored: false };
  }

  // 若有精準 TDEE，以 TDEE 作為安全天花板（赤字歸零）
  if (typeof tdee === "number" && tdee >= 500 && tdee <= 10000) {
    const anchoredTarget = Math.max(baseTarget, Math.round(tdee));
    return { target: anchoredTarget, isRefeed: true, tdeeAnchored: true };
  }

  // 無 TDEE 時以預設追加熱量回補
  const extra = settings?.customExtraCalories ?? DEFAULT_REFEED_SETTINGS.customExtraCalories;
  return {
    target: baseTarget + Math.max(0, extra),
    isRefeed: true,
    tdeeAnchored: false,
  };
}
