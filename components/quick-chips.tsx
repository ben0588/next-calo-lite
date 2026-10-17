"use client";

import { useMemo, useState, useRef, useEffect, useCallback } from "react";
import { Plus, EyeOff, RotateCcw } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { CaloEntry, useCalo } from "@/components/providers/calo-provider";
import { useDragScroll } from "@/hooks/useDragScroll";
import { MealType, MEAL_LABELS, getMealTypeForEntry } from "@/lib/utils/meal-time";
import { normalizeTagName } from "@/lib/tags";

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
 * 支援黑名單過濾、長按/右鍵懸浮「隱藏標籤」與 5 秒 Apple 風格 Toast 復原。
 */
export function QuickChips({
  entries,
  selectedMeal,
  onSelect,
  onOpenLibrary,
}: QuickChipsProps) {
  const { hiddenTagSet, hideTag, unhideTag } = useCalo();

  // 懸浮選單狀態：記錄當前長按/右鍵呼出之食物項目
  const [menuTarget, setMenuTarget] = useState<FrequentFood | null>(null);

  // 輕量 Toast 復原通知狀態
  const [toastItem, setToastItem] = useState<{ name: string } | null>(null);
  const toastTimerRef = useRef<NodeJS.Timeout | null>(null);

  // 行動裝置長按計時器
  const longPressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isLongPressTriggeredRef = useRef(false);

  // 純前端計算當前餐別推薦度最高前 9 項食物（自動排除黑名單）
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

        const normalizedKey = normalizeTagName(trimmedName);
        // 排除黑名單標籤
        if (hiddenTagSet.has(normalizedKey)) continue;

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
    [entries, selectedMeal, hiddenTagSet]
  );

  // 支援桌面端滑鼠左鍵按壓拖曳與滾輪滑動
  const { ref: scrollRef, isDragging } = useDragScroll<HTMLDivElement>();

  // 點擊空白處關閉懸浮選單
  useEffect(() => {
    if (!menuTarget) return;
    function handleClickOutside() {
      setMenuTarget(null);
    }
    window.addEventListener("click", handleClickOutside);
    window.addEventListener("contextmenu", handleClickOutside);
    return () => {
      window.removeEventListener("click", handleClickOutside);
      window.removeEventListener("contextmenu", handleClickOutside);
    };
  }, [menuTarget]);

  // 執行隱藏操作
  const handleExecuteHide = useCallback(
    (food: FrequentFood) => {
      hideTag(food.name);
      setMenuTarget(null);

      // 設定 Toast 提示
      setToastItem({ name: food.name });
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        setToastItem(null);
      }, 5000);
    },
    [hideTag]
  );

  // 執行復原操作
  const handleExecuteUndo = useCallback(() => {
    if (toastItem) {
      unhideTag(toastItem.name);
      setToastItem(null);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    }
  }, [toastItem, unhideTag]);

  // 清除長按計時器
  const clearLongPress = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  // 當無任何紀錄時不渲染標籤區塊
  if (!entries || entries.length === 0) {
    return null;
  }

  const mealLabel = MEAL_LABELS[selectedMeal];

  return (
    <div className="relative flex flex-col gap-1 pt-0.5 min-h-13 w-full min-w-0 max-w-full overflow-hidden">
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
        className={`flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 -mx-1 px-1 transition-colors w-full min-w-0 max-w-full ${
          isDragging ? "cursor-grabbing select-none" : "cursor-grab"
        }`}
      >
        {frequentFoods.map(function renderChip(food) {
          const isMenuOpen = menuTarget?.name === food.name;

          return (
            <div key={food.name} className="relative shrink-0">
              <button
                type="button"
                onClick={function handleClick() {
                  // 若剛結束長按則不觸發選取
                  if (isLongPressTriggeredRef.current) {
                    isLongPressTriggeredRef.current = false;
                    return;
                  }
                  onSelect(food.name, food.calories, food.protein);
                }}
                onContextMenu={function handleContextMenu(e) {
                  e.preventDefault();
                  e.stopPropagation();
                  setMenuTarget(food);
                }}
                onTouchStart={function handleTouchStart() {
                  isLongPressTriggeredRef.current = false;
                  clearLongPress();
                  longPressTimerRef.current = setTimeout(() => {
                    isLongPressTriggeredRef.current = true;
                    if (typeof navigator !== "undefined" && navigator.vibrate) {
                      navigator.vibrate(30);
                    }
                    setMenuTarget(food);
                  }, 500);
                }}
                onTouchEnd={clearLongPress}
                onTouchMove={clearLongPress}
                className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-full text-xs font-medium bg-white text-foreground border transition-all whitespace-nowrap shadow-xs cursor-pointer select-none active:scale-95 ${
                  isMenuOpen
                    ? "ring-2 ring-primary/40 border-primary/50 bg-black/5"
                    : "border-black/8 hover:bg-black/3"
                }`}
                title="長按或右鍵可隱藏此標籤"
              >
                <span className="font-medium">{food.name}</span>
                <span className="text-[11px] text-muted-foreground font-mono tabular-nums font-normal">
                  {food.calories}
                </span>
              </button>

              {/* 懸浮快捷操作選單 */}
              {isMenuOpen && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute left-1/2 -translate-x-1/2 -top-10 z-30 flex items-center shadow-lg rounded-full bg-stone-900 text-white text-[11px] font-medium py-1 px-2.5 whitespace-nowrap animate-in fade-in zoom-in-95 duration-150 border border-white/10"
                >
                  <button
                    type="button"
                    onClick={() => handleExecuteHide(food)}
                    className="flex items-center gap-1.5 text-rose-300 hover:text-rose-200 transition-colors cursor-pointer"
                  >
                    <EyeOff className="w-3 h-3 stroke-[2]" />
                    <span>隱藏此標籤</span>
                  </button>
                  {/* 微型倒三角指示器 */}
                  <div className="absolute left-1/2 -translate-x-1/2 -bottom-1 border-solid border-t-stone-900 border-t-4 border-x-transparent border-x-4 border-b-0 w-0 h-0" />
                </div>
              )}
            </div>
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
            className="inline-flex items-center gap-1 h-7 px-3 rounded-full text-xs font-medium bg-black/3 text-muted-foreground border border-dashed border-black/10 hover:text-foreground hover:bg-black/6 active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3 h-3 stroke-2" />
            <span>更多</span>
          </button>
        )}
      </div>

      {/* Apple 風格 Toast 復原通知 */}
      <AnimatePresence>
        {toastItem && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 bg-stone-900/95 text-stone-100 backdrop-blur-md px-4 py-2.5 rounded-full shadow-xl border border-white/10 text-xs select-none"
          >
            <span className="truncate max-w-44">已隱藏「{toastItem.name}」</span>
            <div className="w-px h-3.5 bg-white/20" />
            <button
              type="button"
              onClick={handleExecuteUndo}
              className="flex items-center gap-1 text-sky-400 hover:text-sky-300 font-semibold cursor-pointer active:scale-95 transition-all"
            >
              <RotateCcw className="w-3 h-3 stroke-[2.2]" />
              <span>復原</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
