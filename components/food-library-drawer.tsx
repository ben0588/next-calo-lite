"use client";

import { useState, useMemo, useEffect } from "react";
import { X, Search } from "lucide-react";
import { CaloEntry } from "@/components/providers/calo-provider";
import {
  MealType,
  MEAL_LABELS,
  getMealTypeForEntry,
} from "@/lib/utils/meal-time";

interface FoodLibraryDrawerProps {
  /** 是否開啟對話框 */
  isOpen: boolean;
  /** 關閉對話框之回調函式 */
  onClose: () => void;
  /** 全量歷史記錄條目 */
  entries: CaloEntry[];
  /** 預設選取之餐別分頁 */
  defaultMeal?: MealType;
  /** 選取特定食物項目之回調函式 */
  onSelect: (item: { name: string; calories: number; protein?: number }) => void;
}

type TabType = "all" | MealType;

interface LibraryFoodItem {
  name: string;
  calories: number;
  protein?: number;
  count: number;
  lastRecordedAt: number;
  mealType: MealType;
}

const TAB_OPTIONS: { id: TabType; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "breakfast", label: MEAL_LABELS.breakfast },
  { id: "lunch", label: MEAL_LABELS.lunch },
  { id: "dinner", label: MEAL_LABELS.dinner },
];

/**
 * 常用食物歷史標籤庫垂直置中對話框 (Food Library Modal)
 */
export function FoodLibraryDrawer({
  isOpen,
  onClose,
  entries,
  defaultMeal = "lunch",
  onSelect,
}: FoodLibraryDrawerProps) {
  const [selectedTab, setSelectedTab] = useState<TabType>(defaultMeal);
  const [searchQuery, setSearchQuery] = useState("");

  // 記錄前次開啟狀態與預設餐別，當從關閉變開啟時即時重置分頁與搜尋文字（遵循 React 19 純函式與無 cascading renders 原則）
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  const [prevDefaultMeal, setPrevDefaultMeal] = useState(defaultMeal);

  if (isOpen !== prevIsOpen || (isOpen && defaultMeal !== prevDefaultMeal)) {
    setPrevIsOpen(isOpen);
    setPrevDefaultMeal(defaultMeal);
    if (isOpen) {
      setSelectedTab(defaultMeal);
      setSearchQuery("");
    }
  }

  // 聚合歷史所有未刪除食物（最多 Top 50 項）
  const filteredFoods = useMemo(
    function computeLibraryFoods() {
      if (!entries || entries.length === 0) {
        return [];
      }

      const foodMap = new Map<string, LibraryFoodItem>();

      for (const entry of entries) {
        if (entry.deletedAt) continue;
        const trimmed = entry.name.trim();
        if (!trimmed) continue;

        const meal = getMealTypeForEntry(entry);
        const normalizedKey = trimmed.toLowerCase();
        const existing = foodMap.get(normalizedKey);

        if (existing) {
          existing.count += 1;
          if (entry.createdAt > existing.lastRecordedAt) {
            existing.name = trimmed;
            existing.calories = entry.calories;
            existing.protein = entry.protein;
            existing.lastRecordedAt = entry.createdAt;
            existing.mealType = meal;
          }
        } else {
          foodMap.set(normalizedKey, {
            name: trimmed,
            calories: entry.calories,
            protein: entry.protein,
            count: 1,
            lastRecordedAt: entry.createdAt,
            mealType: meal,
          });
        }
      }

      const allItems = Array.from(foodMap.values());
      const query = searchQuery.trim().toLowerCase();

      // 過濾分頁與搜尋關鍵字
      return allItems
        .filter(function match(item) {
          // 分頁篩選
          if (selectedTab !== "all" && item.mealType !== selectedTab) {
            return false;
          }
          // 搜尋關鍵字
          if (query && !item.name.toLowerCase().includes(query)) {
            return false;
          }
          return true;
        })
        .sort(function compare(a, b) {
          if (b.count !== a.count) {
            return b.count - a.count;
          }
          return b.lastRecordedAt - a.lastRecordedAt;
        })
        .slice(0, 50);
    },
    [entries, selectedTab, searchQuery]
  );

  // 阻擋背景滾動與 Esc 鍵監聽
  useEffect(() => {
    if (!isOpen) return;

    document.body.style.overflow = "hidden";

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return function cleanup() {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* 背景遮罩 */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-background/80 backdrop-blur-xs transition-opacity animate-in fade-in duration-150"
      />

      {/* 垂直水平置中對話框容器 */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="library-modal-title"
        className="relative w-full max-w-md bg-card border border-border rounded-2xl p-4 shadow-2xl z-10 max-h-[85vh] flex flex-col gap-3 animate-in fade-in zoom-in-95 duration-150"
      >
        {/* 頂部標題列 */}
        <div className="flex items-center justify-between">
          <div>
            <h2 id="library-modal-title" className="text-sm font-semibold text-foreground">
              歷史常用標籤庫
            </h2>
            <p className="text-[11px] text-muted-foreground">
              共聚合 {filteredFoods.length} 項高頻飲食
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors active:scale-95"
          >
            <X className="w-4 h-4 stroke-[1.8]" />
            <span className="sr-only">關閉</span>
          </button>
        </div>

        {/* 搜尋框 */}
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground stroke-[1.8]" />
          <input
            type="text"
            value={searchQuery}
            onChange={function handleChange(e) {
              setSearchQuery(e.target.value);
            }}
            placeholder="搜尋歷史食物名稱..."
            className="w-full bg-white dark:bg-zinc-800 border border-black/[0.08] dark:border-white/10 text-foreground placeholder:text-muted-foreground rounded-xl pl-8 pr-3 py-2 text-xs shadow-xs focus:outline-none focus:ring-2 focus:ring-black/10 transition"
          />
        </div>

        {/* 分頁膠囊切換列 */}
        <div className="grid grid-cols-4 gap-1 bg-muted/50 p-0.5 rounded-lg border border-border/70 select-none">
          {TAB_OPTIONS.map(function renderTab(tab) {
            const isSelected = selectedTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={function handleTabClick() {
                  setSelectedTab(tab.id);
                }}
                className={`py-1 rounded-md text-[11px] font-medium transition-colors duration-150 active:scale-95 text-center border ${
                  isSelected
                    ? "bg-card text-foreground font-semibold shadow-2xs border-border/60"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* 食物項目清單 */}
        <div className="flex-1 overflow-y-auto no-scrollbar -mx-1 px-1 divide-y divide-border/40 min-h-[220px]">
          {filteredFoods.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-muted-foreground gap-1">
              <span className="text-xs">查無符合之歷史食物</span>
            </div>
          ) : (
            filteredFoods.map(function renderFood(food) {
              return (
                <button
                  key={`${food.mealType}-${food.name}`}
                  type="button"
                  onClick={function handleSelect() {
                    onSelect({
                      name: food.name,
                      calories: food.calories,
                      protein: food.protein,
                    });
                    onClose();
                  }}
                  className="w-full flex items-center justify-between py-2.5 px-2 text-left hover:bg-muted/50 rounded-lg transition-colors active:scale-[0.98]"
                >
                  <div className="flex flex-col gap-0.5 min-w-0 pr-2">
                    <span className="text-xs font-medium text-foreground truncate">
                      {food.name}
                    </span>
                    <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                      <span className="bg-muted px-1.5 py-0.2 rounded border border-border/50">
                        {MEAL_LABELS[food.mealType]}
                      </span>
                      <span>記錄 {food.count} 次</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums text-xs">
                    <span className="font-semibold text-foreground">
                      {food.calories} <span className="text-[10px] font-normal text-muted-foreground">kcal</span>
                    </span>
                    {typeof food.protein === "number" && food.protein > 0 && (
                      <span className="text-[11px] text-muted-foreground">
                        {food.protein}g 蛋
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
