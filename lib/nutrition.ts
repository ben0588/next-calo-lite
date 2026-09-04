// 先留存，未來可能再調整

// // 活動係數對照
// export const ACTIVITY_MULTIPLIERS = {
//   sedentary: 1.2,      // 久坐
//   light: 1.375,        // 輕度活動
//   moderate: 1.55,      // 中度活動 (週練3-5次)
//   active: 1.725        // 高強度活動
// };

// // 計算 BMR (Mifflin-St Jeor 公式)
// export function calculateBMR(weight, height, age, gender) {
//   if (gender === 'male') {
//     return 10 * weight + 6.25 * height - 5 * age + 5;
//   }
//   return 10 * weight + 6.25 * height - 5 * age - 161;
// }

// // 根據熱量缺口計算三大營養素目標
// export function calculateTargets(profile) {
//   const bmr = calculateBMR(profile.weight, profile.height, profile.age, profile.gender);
//   const tdee = bmr * (ACTIVITY_MULTIPLIERS[profile.activityLevel] || 1.2);
  
//   // 減脂熱量目標：TDEE * 0.8
//   const targetCalories = Math.round(tdee * 0.8);
  
//   // 蛋白質：重訓/高強度 抓體重 * 1.6 ~ 2.0g (此處以 1.6 為基準)
//   const targetProtein = Math.round(profile.weight * 1.6);
  
//   // 脂肪：總熱量 25% (每克 9 卡)
//   const targetFat = Math.round((targetCalories * 0.25) / 9);
  
//   // 碳水：剩餘熱量除以 4 (每克 4 卡)
//   const remainingCaloriesForCarbs = targetCalories - (targetProtein * 4) - (targetFat * 9);
//   const targetCarbs = Math.max(0, Math.round(remainingCaloriesForCarbs / 4));

//   return {
//     bmr: Math.round(bmr),
//     tdee: Math.round(tdee),
//     targetCalories,
//     targetProtein,
//     targetFat,
//     targetCarbs
//   };
// }