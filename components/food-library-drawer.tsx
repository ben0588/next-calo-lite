"use client";

import { useState, useMemo, useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { X, Search, EyeOff, RotateCcw } from "lucide-react";

const emptySubscribe = () => () => {};
import { CaloEntry, useCalo } from "@/components/providers/calo-provider";
import {
  MealType,
  MEAL_LABELS,
  getMealTypeForEntry,
} from "@/lib/utils/meal-time";
import { normalizeTagName } from "@/lib/tags";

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

type TabType = "all" | MealType | "hidden";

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
  { id: "hidden", label: "已隱藏" },
];

/**
 * 常用食物歷史標籤庫垂直置中對話框 (Food Library Modal)
 *
 * @remarks
 * 整合黑名單過濾、標籤管理模式（點擊微型徽章一鍵隱藏）與「已隱藏」分頁恢復機制。
 */
export function FoodLibraryDrawer({
  isOpen,
  onClose,
  entries,
  defaultMeal = "lunch",
  onSelect,
}: FoodLibraryDrawerProps) {
  const { hiddenTags, hiddenTagSet, hideTag, unhideTag } = useCalo();
  const isMounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const [selectedTab, setSelectedTab] = useState<TabType>(defaultMeal);
  const [searchQuery, setSearchQuery] = useState("");
  const [isManageMode, setIsManageMode] = useState(false);

  // 記錄前次開啟狀態與預設餐別，當從關閉變開啟時即時重置分頁與搜尋文字（遵循 React 19 純函式與無 cascading renders 原則）
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  const [prevDefaultMeal, setPrevDefaultMeal] = useState(defaultMeal);

  if (isOpen !== prevIsOpen || (isOpen && defaultMeal !== prevDefaultMeal)) {
    setPrevIsOpen(isOpen);
    setPrevDefaultMeal(defaultMeal);
    if (isOpen) {
      setSelectedTab(defaultMeal);
      setSearchQuery("");
      setIsManageMode(false);
    }
  }

  // 聚合歷史所有未刪除食物（排除已隱藏黑名單，最多 Top 50 項）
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

        const normalizedKey = normalizeTagName(trimmed);
        // 排除黑名單標籤
        if (hiddenTagSet.has(normalizedKey)) continue;

        const meal = getMealTypeForEntry(entry);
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
    [entries, selectedTab, searchQuery, hiddenTagSet]
  );

  // 已隱藏標籤清單（支援關鍵字搜尋）
  const filteredHiddenTags = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return hiddenTags;
    return hiddenTags.filter((t) => t.originalName.toLowerCase().includes(query));
  }, [hiddenTags, searchQuery]);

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

  if (!isOpen || !isMounted) {
    return null;
  }

  const isHiddenTab = selectedTab === "hidden";

  const drawerContent = (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* 背景遮罩 */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/50 backdrop-blur-xs animate-overlay-enter"
      />

      {/* 垂直水平置中對話框容器 */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="library-modal-title"
        className="relative w-full max-w-md bg-card-solid border border-border rounded-2xl p-3.5 shadow-2xl z-10 max-h-[85vh] flex flex-col gap-2 animate-dialog-enter"
      >
        {/* 頂部標題列（固定高度 h-7，切換已隱藏分頁隱藏「管理」鈕時零抖動） */}
        <div className="flex items-center justify-between h-7 shrink-0">
          <div className="flex items-baseline gap-2 min-w-0">
            <h2 id="library-modal-title" className="text-sm font-semibold text-foreground truncate">
              歷史常用標籤庫
            </h2>
            <span className="text-[11px] text-muted-foreground shrink-0">
              {isHiddenTab
                ? `封存 ${filteredHiddenTags.length} 項`
                : `聚合 ${filteredFoods.length} 項`}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {/* 管理模式切換按鈕（僅在非已隱藏分頁呈現） */}
            {!isHiddenTab && filteredFoods.length > 0 && (
              <button
                type="button"
                onClick={() => setIsManageMode((prev) => !prev)}
                className={`text-[11px] font-medium px-2 py-0.5 rounded-md transition-colors active:scale-95 cursor-pointer ${
                  isManageMode
                    ? "bg-danger/12 text-danger font-semibold"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {isManageMode ? "完成" : "管理"}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="關閉歷史常用標籤庫"
              className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors active:scale-95"
            >
              <X className="w-4 h-4 stroke-[1.8]" aria-hidden="true" />
              <span className="sr-only">關閉</span>
            </button>
          </div>
        </div>

        {/* 搜尋框（緊湊高度） */}
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground stroke-[1.8]" aria-hidden="true" />
          <input
            type="text"
            aria-label={isHiddenTab ? "搜尋已隱藏標籤名稱" : "搜尋歷史食物名稱"}
            value={searchQuery}
            onChange={function handleChange(e) {
              setSearchQuery(e.target.value);
            }}
            placeholder={isHiddenTab ? "搜尋已隱藏標籤名稱…" : "搜尋歷史食物名稱…"}
            className="w-full bg-surface border border-input-border/75 text-foreground placeholder:text-muted-foreground rounded-lg pl-8 pr-3 py-1.5 text-xs shadow-xs focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 transition-[border-color,box-shadow] duration-150"
          />
        </div>

        {/* 分頁膠囊切換列（強制 flex 橫向單排等分，杜絕垂直跑版） */}
        <div className="flex items-center gap-1 bg-muted/60 p-0.5 rounded-lg border border-border/70 select-none w-full">
          {TAB_OPTIONS.map(function renderTab(tab) {
            const isSelected = selectedTab === tab.id;
            const isHiddenOption = tab.id === "hidden";
            return (
              <button
                key={tab.id}
                type="button"
                onClick={function handleTabClick() {
                  setSelectedTab(tab.id);
                  if (tab.id === "hidden") {
                    setIsManageMode(false);
                  }
                }}
                className={`flex-1 py-1 rounded-md text-[11px] font-medium transition-colors duration-150 active:scale-95 text-center border relative min-w-0 ${
                  isSelected
                    ? "bg-surface text-foreground font-semibold shadow-2xs border-border/60"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                <span className="truncate">{tab.label}</span>
                {isHiddenOption && hiddenTags.length > 0 && (
                  <span className="ml-0.5 text-[10px] px-1 bg-muted text-muted-foreground rounded-full font-mono tabular-nums">
                    {hiddenTags.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* 食物項目清單（保留捲動線索並防止捲動穿透背景） */}
        <div className="flex-1 overflow-y-auto overscroll-contain -mx-1 px-1 divide-y divide-border/50 min-h-55">
          {/* A. 已隱藏分頁 */}
          {isHiddenTab ? (
            filteredHiddenTags.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-1.5 text-center">
                <EyeOff className="w-6 h-6 stroke-[1.5] text-muted-foreground/60" />
                <span className="text-xs font-medium">尚無已隱藏標籤</span>
                <span className="text-[11px] text-muted-foreground/70">
                  在標籤列長按或在歷史標籤庫點擊「管理」即可將食物排除推薦
                </span>
              </div>
            ) : (
              filteredHiddenTags.map(function renderHiddenItem(item) {
                const dateStr = new Date(item.hiddenAt).toLocaleDateString(undefined, {
                  month: "numeric",
                  day: "numeric",
                });
                return (
                  <div
                    key={item.normalizedName}
                    className="w-full flex items-center justify-between py-2.5 px-2 text-left hover:bg-muted/30 rounded-lg transition-colors"
                  >
                    <div className="flex flex-col gap-0.5 min-w-0 pr-2">
                      <span className="text-xs font-medium text-muted-foreground line-through decoration-muted-foreground/50 truncate">
                        {item.originalName}
                      </span>
                      <span className="text-[10px] text-muted-foreground/70">
                        於 {dateStr} 隱藏
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => unhideTag(item.normalizedName)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-accent bg-accent/10 hover:bg-accent/18 rounded-md transition-colors active:scale-95 shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3 stroke-2" aria-hidden="true" />
                      <span>恢復推薦</span>
                    </button>
                  </div>
                );
              })
            )
          ) : (
            /* B. 常規標籤推薦分頁 */
            filteredFoods.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-muted-foreground gap-1">
                <span className="text-xs">查無符合之歷史食物</span>
              </div>
            ) : (
              filteredFoods.map(function renderFood(food) {
                return (
                  <div
                    key={`${food.mealType}-${food.name}`}
                    className="w-full flex items-center justify-between py-2 px-2 hover:bg-muted/50 rounded-lg transition-colors group"
                  >
                    <button
                      type="button"
                      disabled={isManageMode}
                      onClick={function handleSelect() {
                        if (isManageMode) return;
                        onSelect({
                          name: food.name,
                          calories: food.calories,
                          protein: food.protein,
                        });
                        onClose();
                      }}
                      className="flex-1 flex items-center justify-between text-left min-w-0 pr-2 cursor-pointer disabled:cursor-default"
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

                    {/* 管理模式下的隱藏按鈕 */}
                    {isManageMode && (
                      <button
                        type="button"
                        onClick={() => hideTag(food.name)}
                        className="p-1.5 ml-2 text-danger hover:bg-danger/12 rounded-md transition-colors active:scale-95 cursor-pointer shrink-0"
                        title="自常用標籤中排除此食物"
                        aria-label={`隱藏 ${food.name}`}
                      >
                        <EyeOff className="w-3.5 h-3.5 stroke-2" aria-hidden="true" />
                        <span className="sr-only">隱藏此食物</span>
                      </button>
                    )}
                  </div>
                );
              })
            )
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(drawerContent, document.body);
}
