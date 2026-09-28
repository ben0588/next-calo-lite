"use client";

import { useMemo, useState, useEffect, useRef } from "react";
import { CaloEntry } from "@/components/providers/calo-provider";

interface AutocompleteItem {
  name: string;
  calories: number;
  protein?: number;
  count: number;
  lastRecordedAt: number;
}

interface FoodAutocompleteProps {
  /** 使用者在輸入框鍵入的搜尋文字 */
  query: string;
  /** 全量歷史記錄條目 */
  entries: CaloEntry[];
  /** 是否顯示浮層 */
  isOpen: boolean;
  /** 選取特定建議項目時之回調函式 */
  onSelect: (item: { name: string; calories: number; protein?: number }) => void;
  /** 請求關閉浮層（如按 Escape 或點擊外部） */
  onClose: () => void;
}

/**
 * 食物名稱歷史即時聯想下拉清單 (Food Autocomplete)
 */
export function FoodAutocomplete({
  query,
  entries,
  isOpen,
  onSelect,
  onClose,
}: FoodAutocompleteProps) {
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  const trimmedQuery = query.trim().toLowerCase();

  // 計算符合前綴或包含關鍵字之推薦食物清單（最多 5 筆）
  const suggestions = useMemo(
    function filterSuggestions() {
      if (!trimmedQuery || !entries || entries.length === 0) {
        return [];
      }

      // 聚合所有歷史食物
      const foodMap = new Map<string, AutocompleteItem>();

      for (const entry of entries) {
        if (entry.deletedAt) continue;
        const name = entry.name.trim();
        if (!name) continue;

        const normalizedKey = name.toLowerCase();
        const existing = foodMap.get(normalizedKey);

        if (existing) {
          existing.count += 1;
          if (entry.createdAt > existing.lastRecordedAt) {
            existing.name = name;
            existing.calories = entry.calories;
            existing.protein = entry.protein;
            existing.lastRecordedAt = entry.createdAt;
          }
        } else {
          foodMap.set(normalizedKey, {
            name,
            calories: entry.calories,
            protein: entry.protein,
            count: 1,
            lastRecordedAt: entry.createdAt,
          });
        }
      }

      const allUnique = Array.from(foodMap.values());

      // 篩選匹配項目：區分「前綴相符」與「包含相符」
      const prefixMatches: AutocompleteItem[] = [];
      const includeMatches: AutocompleteItem[] = [];

      for (const item of allUnique) {
        const itemKey = item.name.toLowerCase();
        if (itemKey === trimmedQuery) {
          // 若名稱已完全相同則不需再次強烈推薦或可排在首位
          prefixMatches.push(item);
        } else if (itemKey.startsWith(trimmedQuery)) {
          prefixMatches.push(item);
        } else if (itemKey.includes(trimmedQuery)) {
          includeMatches.push(item);
        }
      }

      // 依頻率降序排列
      function sortByCount(a: AutocompleteItem, b: AutocompleteItem) {
        if (b.count !== a.count) {
          return b.count - a.count;
        }
        return b.lastRecordedAt - a.lastRecordedAt;
      }

      prefixMatches.sort(sortByCount);
      includeMatches.sort(sortByCount);

      return [...prefixMatches, ...includeMatches].slice(0, 5);
    },
    [trimmedQuery, entries]
  );

  // 記錄前一次 suggestions 參照，若發生變動則在 render 期間重設焦點索引（遵循 React 19 純函式與無 cascading renders 原則）
  const [prevSuggestions, setPrevSuggestions] = useState(suggestions);
  if (suggestions !== prevSuggestions) {
    setPrevSuggestions(suggestions);
    setActiveIndex(-1);
  }

  // 鍵盤導航監聽（上下鍵與 Enter）
  useEffect(() => {
    if (!isOpen || suggestions.length === 0) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex(function moveDown(prev) {
          return prev < suggestions.length - 1 ? prev + 1 : 0;
        });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex(function moveUp(prev) {
          return prev > 0 ? prev - 1 : suggestions.length - 1;
        });
      } else if (e.key === "Enter" && activeIndex >= 0 && activeIndex < suggestions.length) {
        e.preventDefault();
        const selected = suggestions[activeIndex];
        onSelect({
          name: selected.name,
          calories: selected.calories,
          protein: selected.protein,
        });
      } else if (e.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return function cleanup() {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, suggestions, activeIndex, onSelect, onClose]);

  // 若不開啟或無匹配項目則不渲染
  if (!isOpen || suggestions.length === 0) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className="absolute top-full left-0 right-0 mt-1 z-30 bg-card border border-border rounded-lg shadow-lg overflow-hidden divide-y divide-border/40 animate-in fade-in-50 duration-150"
    >
      {suggestions.map(function renderItem(item, index) {
        const isFocused = index === activeIndex;
        return (
          <button
            key={item.name}
            type="button"
            onMouseDown={function handleMouseDown(e) {
              // 防止輸入框在點擊時過早 blur 導致選取失敗
              e.preventDefault();
            }}
            onClick={function handleClick() {
              onSelect({
                name: item.name,
                calories: item.calories,
                protein: item.protein,
              });
            }}
            onMouseEnter={function handleMouseEnter() {
              setActiveIndex(index);
            }}
            className={`w-full flex items-center justify-between px-3 py-2 text-left text-xs transition-colors ${
              isFocused ? "bg-muted text-foreground" : "hover:bg-muted/60 text-card-foreground"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0 pr-2">
              <span className="font-medium truncate">{item.name}</span>
              <span className="text-[10px] text-muted-foreground shrink-0">
                記錄 {item.count} 次
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 font-mono tabular-nums text-muted-foreground text-[11px]">
              <span>{item.calories} kcal</span>
              {typeof item.protein === "number" && item.protein > 0 && (
                <span className="text-[10px] bg-muted/80 px-1 py-0.2 rounded border border-border/50">
                  {item.protein}g 蛋
                </span>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
