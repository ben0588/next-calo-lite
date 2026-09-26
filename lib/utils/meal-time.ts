/**
 * 餐別種類識別碼（精簡為經典三餐）
 */
export type MealType = "breakfast" | "lunch" | "dinner";

/**
 * 餐別顯示名稱對照表
 */
export const MEAL_LABELS: Record<MealType, string> = {
  breakfast: "早餐",
  lunch: "午餐",
  dinner: "晚餐",
};

/**
 * 餐別時段區間說明對照表
 */
export const MEAL_TIME_DESCRIPTIONS: Record<MealType, string> = {
  breakfast: "05:00 - 11:00",
  lunch: "11:00 - 16:30",
  dinner: "16:30 - 05:00",
};

/**
 * 依指定時間戳記或當前時間自動解析所屬餐別
 *
 * @param timestamp - 毫秒時間戳記（預設為 Date.now()）
 * @returns 所屬餐別識別碼 (breakfast | lunch | dinner)
 */
export function resolveMealType(timestamp: number = Date.now()): MealType {
  const date = new Date(timestamp);
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const totalMinutes = hours * 60 + minutes;

  // 05:00 ~ 10:59 (300 ~ 659 分鐘)：早餐
  if (totalMinutes >= 300 && totalMinutes < 660) {
    return "breakfast";
  }

  // 11:00 ~ 16:29 (660 ~ 989 分鐘)：午餐（含下午茶）
  if (totalMinutes >= 660 && totalMinutes < 990) {
    return "lunch";
  }

  // 16:30 ~ 04:59：晚餐（含宵夜）
  return "dinner";
}

/**
 * 解析單筆飲食紀錄所屬餐別（舊資料無 mealType 或為舊版 snack 時依 createdAt 動態解析）
 */
export function getMealTypeForEntry(entry: {
  createdAt: number;
  mealType?: string;
}): MealType {
  if (
    entry.mealType &&
    (entry.mealType === "breakfast" ||
      entry.mealType === "lunch" ||
      entry.mealType === "dinner")
  ) {
    return entry.mealType;
  }
  return resolveMealType(entry.createdAt);
}
