"use client";

import { useMemo } from "react";
import { CaloEntry } from "@/components/providers/calo-provider";
import { useDragScroll } from "@/hooks/useDragScroll";

/**
 * 常用速選標籤組件屬性介面
 */
interface QuickChipsProps {
  /** 全量歷史飲食紀錄條目 */
  entries: CaloEntry[];
  /** 點選特定食物標籤時之回調函式，自動回填名稱、熱量與蛋白質至輸入表單 */
  onSelect: (name: string, calories: number, protein?: number) => void;
}

/**
 * 常用速選標籤最大顯示數量（透過水平滑動瀏覽）
 */
const MAX_CHIPS = 10;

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
 * 常用速選標籤 (Quick Chips) 組件
 * 
 * @remarks
 * 自動由歷史紀錄統計並結合近 14 天近期加權，計算出推薦度最高的前 10 項食物，提供一鍵快速填寫。若無歷史紀錄則自動隱藏不渲染。
 */
export function QuickChips({ entries, onSelect }: QuickChipsProps) {
  // 純前端計算推薦度最高前 10 項食物（近 14 天記錄享 2.5 倍權重）
  const frequentFoods = useMemo(
    function calculateFrequentFoods() {
      if (!entries || entries.length === 0) {
        return [];
      }

      const now = Date.now();
      // Key 為正規化小寫字串（如 "latte"），Value 為呈現用物件
      const foodMap = new Map<string, FrequentFood>();

      for (const entry of entries) {
        const trimmedName = entry.name.trim();
        if (!trimmedName) continue;

        const normalizedKey = trimmedName.toLowerCase();
        const isRecent = now - entry.createdAt <= RECENT_WINDOW_MS;
        const entryWeight = isRecent ? RECENT_WEIGHT : BASE_WEIGHT;
        const existing = foodMap.get(normalizedKey);

        if (existing) {
          existing.count += 1;
          existing.score += entryWeight;
          // 若同一食物在歷史上有不同數值，以最近一次記錄的熱量、蛋白質與顯示名稱為準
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
        // 1. 綜合加權得分高者優先（近期常吃或高頻累積者優先）
        if (b.score !== a.score) {
          return b.score - a.score;
        }
        // 2. 得分相同時，以最近記錄時間較新者優先
        return b.lastRecordedAt - a.lastRecordedAt;
      });

      return sorted.slice(0, MAX_CHIPS);
    },
    [entries]
  );

  // 支援桌面端滑鼠左鍵按壓拖曳與滾輪滑動
  const { ref: scrollRef, isDragging } = useDragScroll<HTMLDivElement>();

  // 冷啟動或無資料時平滑隱藏，保持介面極簡乾淨
  if (frequentFoods.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-1 pt-0.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-muted-foreground">常用速選</span>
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
              className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-xs font-medium bg-muted/40 text-card-foreground border border-border hover:bg-muted active:scale-95 transition-all whitespace-nowrap shrink-0 shadow-2xs"
            >
              <span>{food.name}</span>
              <span className="text-[11px] text-muted-foreground font-normal">
                {food.calories} kcal
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
