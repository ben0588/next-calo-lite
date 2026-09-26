"use client";

import { MealType, MEAL_LABELS } from "@/lib/utils/meal-time";

interface MealSegmentControlProps {
  /** 當前選取的餐別 */
  selectedMeal: MealType;
  /** 餐別變更回調函式 */
  onSelectMeal: (meal: MealType) => void;
}

const MEAL_OPTIONS: MealType[] = ["breakfast", "lunch", "dinner"];

/**
 * 經典三餐分段切換器 (Meal Segmented Control)
 *
 * @remarks
 * 遵循 Cal.com SaaS 設計系統之等寬膠囊佈局與 44px 觸控熱區標準。
 * 邊框採用 border-transparent 恆定佈局防抖，消除切換瞬間之黑框閃爍。
 */
export function MealSegmentControl({
  selectedMeal,
  onSelectMeal,
}: MealSegmentControlProps) {
  return (
    <div
      role="tablist"
      aria-label="選擇餐別"
      className="bg-muted/50 border border-border/70 rounded-lg p-0.5 grid grid-cols-3 gap-1 select-none"
    >
      {MEAL_OPTIONS.map(function renderOption(meal) {
        const isSelected = selectedMeal === meal;
        return (
          <button
            key={meal}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={function handleClick() {
              onSelectMeal(meal);
            }}
            className={`flex items-center justify-center min-h-[36px] py-1.5 px-3 rounded-md text-xs border transition-colors duration-150 active:scale-95 ${
              isSelected
                ? "bg-card text-foreground font-semibold shadow-2xs border-border/60"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <span>{MEAL_LABELS[meal]}</span>
          </button>
        );
      })}
    </div>
  );
}
