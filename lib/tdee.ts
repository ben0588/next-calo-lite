/**
 * TDEE / BMR 科學試算工具模組 (Mifflin-St Jeor 公式與 PAL 活動強度)
 * 依據 docs/PRIORITY.md 規格實作
 */

export type Gender = "male" | "female";

export interface UserProfile {
  gender: Gender;
  age: number;
  height: number;
  weight: number;
  activityLevel: number;
}

export interface ActivityOption {
  value: number;
  label: string;
  description: string;
}

export const ACTIVITY_OPTIONS: ActivityOption[] = [
  {
    value: 1.2,
    label: "久坐少動",
    description: "辦公室工作、幾乎不運動",
  },
  {
    value: 1.375,
    label: "輕度活動",
    description: "每週輕度運動 1–3 天",
  },
  {
    value: 1.55,
    label: "中度活動",
    description: "每週中度運動 3–5 天",
  },
  {
    value: 1.725,
    label: "高強度活動",
    description: "每週重訓/高強度運動 6–7 天",
  },
];

export interface TdeeCalculationResult {
  bmr: number;
  tdee: number;
  maintenanceCalories: number;
  fatLossCalories: number;
  proteinRange: {
    min: number;
    max: number;
  };
}

/**
 * 計算基礎代謝率 (BMR) - Mifflin-St Jeor 公式
 * 男性：10 × 體重(kg) + 6.25 × 身高(cm) - 5 × 年齡 + 5
 * 女性：10 × 體重(kg) + 6.25 × 身高(cm) - 5 × 年齡 - 161
 */
export function calculateBMR(gender: Gender, weight: number, height: number, age: number): number {
  if (weight <= 0 || height <= 0 || age <= 0) {
    return 0;
  }
  const base = 10 * weight + 6.25 * height - 5 * age;
  return Math.round(gender === "male" ? base + 5 : base - 161);
}

/**
 * 依據日常活動強度計算建議蛋白質攝取量範圍 (g/日)
 * 聯動 PAL 活動強度係數：
 * - 久坐 (1.2)：體重 × 1.1 ~ 1.2 g (國健署成人基本基準)
 * - 輕度 (1.375)：體重 × 1.2 ~ 1.4 g
 * - 中度 (1.55)：體重 × 1.4 ~ 1.6 g (運動維持)
 * - 高強度 (1.725)：體重 × 1.6 ~ 1.8 g (減脂維持肌肉與高強度修復)
 */
export function calculateProteinRange(
  weight: number,
  activityLevel: number
): { min: number; max: number } {
  if (weight <= 0) {
    return { min: 0, max: 0 };
  }

  let minMultiplier = 1.1;
  let maxMultiplier = 1.2;

  if (activityLevel > 1.6) {
    minMultiplier = 1.6;
    maxMultiplier = 1.8;
  } else if (activityLevel > 1.4) {
    minMultiplier = 1.4;
    maxMultiplier = 1.6;
  } else if (activityLevel > 1.25) {
    minMultiplier = 1.2;
    maxMultiplier = 1.4;
  }

  return {
    min: Math.round(weight * minMultiplier),
    max: Math.round(weight * maxMultiplier),
  };
}

/**
 * 計算完整 TDEE / BMR 數值與目標熱量
 */
export function calculateTdee(profile: UserProfile): TdeeCalculationResult | null {
  const { gender, age, height, weight, activityLevel } = profile;

  if (
    !gender ||
    isNaN(age) ||
    age < 10 ||
    age > 120 ||
    isNaN(height) ||
    height < 50 ||
    height > 250 ||
    isNaN(weight) ||
    weight < 20 ||
    weight > 300 ||
    isNaN(activityLevel) ||
    activityLevel <= 0
  ) {
    return null;
  }

  const bmr = calculateBMR(gender, weight, height, age);
  const tdee = Math.round(bmr * activityLevel);
  const maintenanceCalories = tdee;
  // 高效減脂：20% 赤字 (TDEE × 0.8)，並以基礎代謝 (BMR) 為保底防線，避免觸發生存飢餓模式
  const fatLossCalories = Math.max(bmr, Math.round(tdee * 0.8));
  const proteinRange = calculateProteinRange(weight, activityLevel);

  return {
    bmr,
    tdee,
    maintenanceCalories,
    fatLossCalories,
    proteinRange,
  };
}
