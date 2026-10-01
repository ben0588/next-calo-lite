"use client";

import { useMemo } from "react";
import { Plus } from "lucide-react";
import { CaloEntry } from "@/components/providers/calo-provider";
import { useDragScroll } from "@/hooks/useDragScroll";
import { MealType, MEAL_LABELS, getMealTypeForEntry } from "@/lib/utils/meal-time";

/**
 * 常用速選標籤組件屬性介面
 */
interface QuickChipsProps {
  /** 全量歷史飲食紀錄條目 */
  entries: CaloEntry[];
  /** 當前選定之餐別 */
  selectedMeal: MealType;
  /** 點選特定食物標籤時之回調函式，自動回填名稱、熱量與蛋白質至輸入表單 */
  onSelect: (name: string, calories: number, protein?: number) => void;
  /** 點選「＋更多」展開歷史標籤庫抽屜之回調函式 */
  onOpenLibrary?: () => void;
}

/**
 * 常用速選標籤最大顯示數量（扣除末端「更多」按鈕，實質呈現 9 項）
 */
const MAX_CHIPS = 9;

/**
 * 近期記錄判定窗口（14 天毫秒數）
 */
const RECENT_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;

/**
 * 近 14 天記錄之計分加權倍數
 */
const RECENT_WEIGHT = 2.5;

/**
 * 超過 14 天之歷史記錄基礎權重
 */
const BASE_WEIGHT = 1.0;

/**
 * 頻率統計聚合內部資料結構
 */
interface FrequentFood {
  /** 呈現用食物名稱（保留最後一次記錄之大小寫格式） */
  name: string;
  /** 熱量數值 (kcal) */
  calories: number;
  /** 蛋白質克數 (g，可為空) */
  protein?: number;
  /** 歷史累計出現頻率計數 */
  count: number;
  /** 結合近期加權的綜合評分 */
  score: number;
  /** 最後記錄時間戳記（用於時間仲裁，毫秒） */
  lastRecordedAt: number;
}

/**
 * 智慧常用速選標籤 (Quick Chips) 組件
 *
 * @remarks
 * 依據當前選取餐別（早/午/晚/點心）動態過濾歷史紀錄，結合近 14 天近期加權，
 * 計算出該餐別推薦度最高的前 9 項食物，末端附帶「＋更多」按鈕調出完整標籤庫。
 */
export function QuickChips({
  entries,
  selectedMeal,
  onSelect,
  onOpenLibrary,
}: QuickChipsProps) {
  // 純前端計算當前餐別推薦度最高前 9 項食物
  const frequentFoods = useMemo(
    function calculateFrequentFoods() {
      if (!entries || entries.length === 0) {
        return [];
      }

      // 取 entries 中最新記錄時間作為參照基準，維持 useMemo 之純函數與冪等性 (React purity 規範)
      let referenceTime = 0;
      for (const entry of entries) {
        if (!entry.deletedAt && entry.createdAt > referenceTime) {
          referenceTime = entry.createdAt;
        }
      }

      // Key 為正規化小寫字串（如 "latte"），Value 為呈現用物件
      const foodMap = new Map<string, FrequentFood>();

      for (const entry of entries) {
        // 排除已刪除紀錄
        if (entry.deletedAt) continue;

        const trimmedName = entry.name.trim();
        if (!trimmedName) continue;

        // 僅計算符合當前餐別之紀錄（向下相容：無 mealType 則依時間動態推導）
        const entryMeal = getMealTypeForEntry(entry);
        if (entryMeal !== selectedMeal) continue;

        const normalizedKey = trimmedName.toLowerCase();
        const isRecent = referenceTime - entry.createdAt <= RECENT_WINDOW_MS;
        const entryWeight = isRecent ? RECENT_WEIGHT : BASE_WEIGHT;
        const existing = foodMap.get(normalizedKey);

        if (existing) {
          existing.count += 1;
          existing.score += entryWeight;
          // 若同一食物在歷史上有不同數值，以最近一次記錄的數值為準
          if (entry.createdAt > existing.lastRecordedAt) {
            existing.name = trimmedName;
            existing.calories = entry.calories;
            existing.protein = entry.protein;
            existing.lastRecordedAt = entry.createdAt;
          }
        } else {
          foodMap.set(normalizedKey, {
            name: trimmedName,
            calories: entry.calories,
            protein: entry.protein,
            count: 1,
            score: entryWeight,
            lastRecordedAt: entry.createdAt,
          });
        }
      }

      const sorted = Array.from(foodMap.values()).sort(function compare(a, b) {
        // 1. 綜合加權得分高者優先
        if (b.score !== a.score) {
          return b.score - a.score;
        }
        // 2. 得分相同時，以最近記錄時間較新者優先
        return b.lastRecordedAt - a.lastRecordedAt;
      });

      return sorted.slice(0, MAX_CHIPS);
    },
    [entries, selectedMeal]
  );

  // 支援桌面端滑鼠左鍵按壓拖曳與滾輪滑動
  const { ref: scrollRef, isDragging } = useDragScroll<HTMLDivElement>();

  // 當無任何紀錄時不渲染標籤區塊
  if (!entries || entries.length === 0) {
    return null;
  }

  const mealLabel = MEAL_LABELS[selectedMeal];

  return (
    <div className="flex flex-col gap-1 pt-0.5 min-h-[52px]">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-muted-foreground">
          常用速選 · {mealLabel}
        </span>
        {onOpenLibrary && (
          <button
            type="button"
            onClick={onOpenLibrary}
            className="text-[11px] text-muted-foreground hover:text-foreground transition-colors active:scale-95"
          >
            全部標籤
          </button>
        )}
      </div>

      <div
        ref={scrollRef}
        className={`flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 -mx-1 px-1 transition-colors ${
          isDragging ? "cursor-grabbing select-none" : "cursor-grab"
        }`}
      >
        {frequentFoods.map(function renderChip(food) {
          return (
            <button
              key={food.name}
              type="button"
              onClick={function handleClick() {
                onSelect(food.name, food.calories, food.protein);
              }}
              className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full text-xs font-medium bg-white dark:bg-zinc-800 text-foreground border border-black/[0.08] dark:border-white/10 hover:bg-black/[0.03] dark:hover:bg-white/[0.05] active:scale-95 transition-all whitespace-nowrap shrink-0 shadow-xs"
            >
              <span className="font-medium">{food.name}</span>
              <span className="text-[11px] text-muted-foreground font-mono tabular-nums font-normal">
                {food.calories}
              </span>
            </button>
          );
        })}

        {/* 冷啟動保護提示：若當前餐別尚無紀錄 */}
        {frequentFoods.length === 0 && (
          <span className="text-xs text-muted-foreground/70 py-1 px-1 whitespace-nowrap">
            尚無{mealLabel}常用項目，新增紀錄後自動推薦
          </span>
        )}

        {/* 次級「＋更多」按鈕：調出完整標籤庫抽屜 */}
        {onOpenLibrary && (
          <button
            type="button"
            onClick={onOpenLibrary}
            className="inline-flex items-center gap-1 h-7 px-3 rounded-full text-xs font-medium bg-black/[0.03] dark:bg-white/[0.04] text-muted-foreground border border-dashed border-black/[0.1] dark:border-white/15 hover:text-foreground hover:bg-black/[0.06] active:scale-95 transition-all whitespace-nowrap shrink-0"
          >
            <Plus className="w-3 h-3 stroke-[2]" />
            <span>更多</span>
          </button>
        )}
      </div>
    </div>
  );
}
