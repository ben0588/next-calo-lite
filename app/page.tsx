"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { useCalo } from "@/components/providers/calo-provider";
import { CalorieProgress } from "@/components/calorie-progress";
import { DateNavigator } from "@/components/date-navigator";
import { DateRange } from "@/hooks/useFlatpickr";
import { QuickChips } from "@/components/quick-chips";
import { MealSegmentControl } from "@/components/meal-segment-control";
import { FoodAutocomplete } from "@/components/food-autocomplete";
import { FoodLibraryDrawer } from "@/components/food-library-drawer";
import { MetricQuickInput } from "@/components/body-metrics/metric-quick-input";
import { calculateProteinRange } from "@/lib/tdee";
import {
  MealType,
  MEAL_LABELS,
  resolveMealType,
  getMealTypeForEntry,
} from "@/lib/utils/meal-time";
import "flatpickr/dist/flatpickr.min.css";

interface CaloFormData {
  name: string;
  calories: string;
  protein: string;
}

const INITIAL_FORM_DATA: CaloFormData = { name: "", calories: "", protein: "" };

// 取得今日日期字串 (YYYY-MM-DD)
function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = (now.getMonth() + 1).toString().padStart(2, "0");
  const day = now.getDate().toString().padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// 將時間戳轉換為 YYYY-MM-DD
function formatTimestampToDate(timestamp: number): string {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const day = date.getDate().toString().padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// 將時間戳轉換為 24 小時制時間字串 (HH:mm)
function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  const hours = date.getHours().toString().padStart(2, "0");
  const minutes = date.getMinutes().toString().padStart(2, "0");
  return `${hours}:${minutes}`;
}

export default function Home() {
  const todayDate = getTodayDateString();
  const {
    entries,
    targetCalories,
    userProfile,
    metricSettings,
    hasMounted,
    addEntry,
    deleteEntry,
    updateTargetCalories,
    getTargetForDate,
  } = useCalo();

  const [selectedRange, setSelectedRange] = useState<DateRange>({
    startDate: todayDate,
    endDate: todayDate,
  });
  const [formData, setFormData] = useState<CaloFormData>(INITIAL_FORM_DATA);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedMeal, setSelectedMeal] = useState<MealType>(function getInitialMeal() {
    return resolveMealType();
  });
  const [isAutocompleteOpen, setIsAutocompleteOpen] = useState(false);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);

  // 根據當前選定的日期區間過濾飲食紀錄，並保證依 createdAt 降序（最新在最上方）
  const filteredEntries = entries
    .filter(function matchRange(item) {
      const itemDate = formatTimestampToDate(item.createdAt);
      return itemDate >= selectedRange.startDate && itemDate <= selectedRange.endDate;
    })
    .sort(function compareCreatedAt(a, b) {
      return (b.createdAt || 0) - (a.createdAt || 0) || b.id.localeCompare(a.id);
    });

  // 累加所選區間的總攝取熱量
  function calculateTotalCalories(): number {
    return filteredEntries.reduce(function sum(total, item) {
      return total + item.calories;
    }, 0);
  }
  const totalCalories = calculateTotalCalories();

  // 累加所選區間的總蛋白質攝取量 (P2，四捨五入至小數點後 1 位防浮點數誤差)
  function calculateTotalProtein(): number {
    const rawSum = filteredEntries.reduce(function sum(total, item) {
      return total + (item.protein || 0);
    }, 0);
    return Math.round(rawSum * 10) / 10;
  }
  const totalProtein = calculateTotalProtein();

  // 根據使用者個人資料計算建議蛋白質範圍
  const targetProteinRange = userProfile
    ? calculateProteinRange(userProfile.weight, userProfile.activityLevel)
    : null;

  // 通用輸入框處理
  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setFormData(function update(prev) {
      return { ...prev, [name]: value };
    });
    if (name === "name") {
      setIsAutocompleteOpen(value.trim().length > 0);
    }
  }

  // 食物名稱按下 Enter 自動將焦點移至熱量輸入框 (維持 3 秒速記流暢度)
  function handleNameKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      setIsAutocompleteOpen(false);
      const caloriesInput = document.getElementById("food-calories") as HTMLInputElement | null;
      if (caloriesInput) {
        caloriesInput.focus();
      }
    }
  }

  // 點擊快捷標籤或聯想項目自動填入表單（不主動 focus 避免行動端自動彈出虛擬鍵盤）
  function handleFoodSelect(name: string, calories: number, protein?: number) {
    setFormData({
      name,
      calories: calories.toString(),
      protein: protein && protein > 0 ? (Math.round(protein * 10) / 10).toString() : "",
    });
    setIsAutocompleteOpen(false);
  }

  // 檢查表單是否填有任一內容
  const hasFormData = Boolean(
    formData.name.trim() || formData.calories.trim() || formData.protein.trim()
  );

  // 一鍵重設表單內容
  function handleResetForm() {
    setFormData(INITIAL_FORM_DATA);
    setIsAutocompleteOpen(false);
  }

  // 接收單一物件形式之食物回調轉接函式（供 Autocomplete 與 LibraryDrawer 使用）
  function handleSelectFoodItem(item: {
    name: string;
    calories: number;
    protein?: number;
  }) {
    handleFoodSelect(item.name, item.calories, item.protein);
  }

  // 新增飲食紀錄
  async function handleAddEntry(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();

    const trimmedName = formData.name.trim();
    const parsedCalories = parseInt(formData.calories, 10);
    const parsedProtein = formData.protein.trim() ? parseFloat(formData.protein) : undefined;
    const validProtein =
      parsedProtein !== undefined && !isNaN(parsedProtein) && parsedProtein >= 0 && parsedProtein <= 500
        ? Math.round(parsedProtein * 10) / 10
        : undefined;

    if (!trimmedName || isNaN(parsedCalories) || parsedCalories <= 0 || parsedCalories > 10000) {
      return;
    }

    setIsSubmitting(true);
    setIsAutocompleteOpen(false);

    // 若使用者正在查詢過去單日，紀錄日期錨定於該日當前時分
    let recordTime = Date.now();
    if (selectedRange.startDate === selectedRange.endDate && selectedRange.startDate !== todayDate) {
      const parts = selectedRange.startDate.split("-").map(Number);
      const targetDate = new Date();
      targetDate.setFullYear(parts[0], parts[1] - 1, parts[2]);
      recordTime = targetDate.getTime();
    }

    await addEntry(trimmedName, parsedCalories, validProtein, recordTime, selectedMeal);
    setFormData(INITIAL_FORM_DATA);
    setIsSubmitting(false);
  }

  // 刪除單筆紀錄
  async function handleDeleteEntry(id: string) {
    await deleteEntry(id);
  }

  const isSingleDay = selectedRange.startDate === selectedRange.endDate;
  const isToday = isSingleDay && selectedRange.startDate === todayDate;
  const effectiveTargetInfo = isSingleDay
    ? getTargetForDate(selectedRange.startDate)
    : { target: targetCalories, isRefeed: false, tdeeAnchored: false };

  // Mount Guard 水合保護：未掛載完成前呈現主體骨架屏
  if (!hasMounted) {
    return (
      <div className="flex flex-col gap-3 w-full animate-pulse">
        <div className="h-14 bg-card border border-border rounded-xl shrink-0" />
        <div className="h-28 bg-card border border-border rounded-xl shrink-0" />
        <div className="h-40 bg-card border border-border rounded-xl shrink-0" />
        <div className="h-32 bg-card/60 border border-border rounded-xl shrink-0" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 w-full flex-1">
      {/* 歷史日期與區間切換導航 (P2 Flatpickr)：固定高度 shrink-0 */}
      <div className="shrink-0">
        <DateNavigator
          selectedRange={selectedRange}
          todayDate={todayDate}
          onRangeChange={setSelectedRange}
        />
      </div>

      {/* 目標熱量可視化進度條 (P1 核心展示與 P2 蛋白質雙指標聯動)：固定高度 shrink-0 */}
      <div className="shrink-0">
        <CalorieProgress
          currentCalories={totalCalories}
          targetCalories={effectiveTargetInfo.target}
          currentProtein={totalProtein}
          targetProteinRange={targetProteinRange}
          onUpdateTarget={updateTargetCalories}
          isRefeedDay={effectiveTargetInfo.isRefeed}
          tdeeAnchored={effectiveTargetInfo.tdeeAnchored}
        />
      </div>

      {/* 身體數據每日極簡速記列 (Phase 2: 依設定開關有條件展示，維持 100dvh App-Shell) */}
      {isSingleDay && (metricSettings.trackWeight || metricSettings.trackWaist) && (
        <div className="shrink-0">
          <MetricQuickInput selectedDate={selectedRange.startDate} />
        </div>
      )}

      {/* 食物與熱量/蛋白質輸入表單：Apple 毛玻璃 + 曜石墨黑膠囊 CTA 佈局 */}
      <section className="shrink-0 backdrop-blur-2xl bg-white/80 dark:bg-zinc-900/80 border border-white/60 dark:border-white/10 rounded-3xl p-4 sm:p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.25)]">
        <form onSubmit={handleAddEntry} className="flex flex-col gap-3">
          {/* 頂部四餐別膠囊切換器 (44px 觸控面積，依時間自動預設) */}
          <MealSegmentControl
            selectedMeal={selectedMeal}
            onSelectMeal={setSelectedMeal}
          />

          <div className="relative flex flex-col gap-1.5">
            <label htmlFor="food-name" className="text-xs font-semibold text-foreground/80 px-0.5">
              食物名稱
            </label>
            <input
              id="food-name"
              name="name"
              type="text"
              value={formData.name}
              onChange={handleInputChange}
              onKeyDown={handleNameKeyDown}
              onFocus={function handleFocus() {
                if (formData.name.trim().length > 0) {
                  setIsAutocompleteOpen(true);
                }
              }}
              placeholder="例如：茶葉蛋、拿鐵"
              required
              maxLength={50}          // [資安] 食物名稱長度上限，與 sanitizeFoodName 同步
              autoComplete="off"
              className="bg-white dark:bg-zinc-800/90 border border-black/[0.08] dark:border-white/10 text-foreground placeholder:text-muted-foreground/70 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black/10 dark:focus:ring-white/15 transition shadow-xs"
            />

            {/* 食物名稱即時歷史聯想下拉浮層 */}
            <FoodAutocomplete
              query={formData.name}
              entries={entries}
              isOpen={isAutocompleteOpen}
              onSelect={handleSelectFoodItem}
              onClose={function handleClose() {
                setIsAutocompleteOpen(false);
              }}
            />
          </div>

          {/* 常用食物快捷標籤 (Quick Chips) - 依選定餐別分流 */}
          <QuickChips
            entries={entries}
            selectedMeal={selectedMeal}
            onSelect={handleFoodSelect}
            onOpenLibrary={function handleOpen() {
              setIsLibraryOpen(true);
            }}
          />

          {/* 第二排：熱量 (50%) + 蛋白質 (50%) 左右對稱並排 */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="food-calories" className="text-xs font-semibold text-foreground/80 px-0.5">
                熱量 (kcal)
              </label>
              <input
                id="food-calories"
                name="calories"
                type="number"
                value={formData.calories}
                onChange={handleInputChange}
                placeholder="例如：150"
                min="1"
                max="10000"
                step="1"
                required
                className="bg-white dark:bg-zinc-800/90 border border-black/[0.08] dark:border-white/10 text-foreground placeholder:text-muted-foreground/70 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black/10 dark:focus:ring-white/15 transition shadow-xs font-mono"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="food-protein" className="text-xs font-semibold text-foreground/80 px-0.5">
                蛋白質 (g) <span className="text-[10px] text-muted-foreground font-normal">(選填)</span>
              </label>
              <input
                id="food-protein"
                name="protein"
                type="number"
                value={formData.protein}
                onChange={handleInputChange}
                placeholder="例如：20 或 12.5"
                min="0"
                max="500"
                step="0.1"
                className="bg-white dark:bg-zinc-800/90 border border-black/[0.08] dark:border-white/10 text-foreground placeholder:text-muted-foreground/70 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black/10 dark:focus:ring-white/15 transition shadow-xs font-mono"
              />
            </div>
          </div>

          {/* 第三排：操作列（Apple 曜石墨黑全圓角膠囊按鈕） */}
          <div className="mt-1 flex items-center gap-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-11 flex-1 bg-foreground text-background font-semibold rounded-full text-sm tracking-wide transition hover:opacity-90 active:scale-[0.98] shadow-sm disabled:opacity-50"
            >
              記錄
            </button>
            {hasFormData && (
              <button
                type="button"
                onClick={handleResetForm}
                title="清空輸入內容"
                aria-label="清空輸入內容"
                className="h-11 w-11 bg-black/[0.04] dark:bg-white/[0.06] text-muted-foreground hover:text-foreground rounded-full text-sm transition flex items-center justify-center shrink-0 active:scale-90"
              >
                <RotateCcw className="w-4 h-4 stroke-[2]" />
              </button>
            )}
          </div>
        </form>
      </section>

      {/* 今日 / 所選日期清單流水帳：自然垂直展開，使用者隨頁面滑動即可完整檢視 */}
      <section className="flex-1 flex flex-col gap-2 w-full">
        <div className="flex items-center justify-between px-1 shrink-0">
          <h2 className="text-sm font-semibold text-foreground">
            {isToday
              ? "今日紀錄"
              : isSingleDay
              ? `${selectedRange.startDate} 紀錄`
              : `${selectedRange.startDate} ~ ${selectedRange.endDate} 紀錄`}
          </h2>
          <span className="text-xs text-muted-foreground font-mono">
            共 {filteredEntries.length} 筆
          </span>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="backdrop-blur-xl bg-white/60 dark:bg-zinc-900/60 border border-white/60 dark:border-white/10 rounded-2xl p-6 text-center flex flex-col items-center justify-center gap-1 shadow-xs py-8">
            <p className="text-sm font-medium text-foreground">
              該期間尚無飲食紀錄
            </p>
            <p className="text-xs text-muted-foreground">
              在上方輸入食物與熱量，記錄飲食吧！
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-2 w-full">
            {filteredEntries.map(function renderEntry(entry) {
              const entryMeal = getMealTypeForEntry(entry);
              const mealLabel = MEAL_LABELS[entryMeal];

              return (
                <li
                  key={entry.id}
                  className="backdrop-blur-xl bg-white/80 dark:bg-zinc-900/80 border border-white/60 dark:border-white/10 rounded-2xl p-3 flex items-center justify-between gap-3 shadow-[0_2px_12px_rgba(0,0,0,0.02)] shrink-0 transition"
                >
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[10px] font-semibold bg-black/[0.04] dark:bg-white/[0.06] text-muted-foreground px-2 py-0.5 rounded-full border border-black/[0.04] dark:border-white/[0.06] shrink-0">
                        {mealLabel}
                      </span>
                      <span className="font-semibold text-foreground text-sm truncate">
                        {entry.name}
                      </span>
                    </div>
                    <time className="text-xs text-muted-foreground/80 mt-0.5 font-mono">
                      {formatTimestampToDate(entry.createdAt)} {formatTime(entry.createdAt)}
                    </time>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <div className="flex flex-col items-end">
                      <span className="font-bold text-foreground text-sm leading-tight font-mono tabular-nums">
                        {entry.calories} <span className="text-xs font-normal text-muted-foreground">kcal</span>
                      </span>
                      {typeof entry.protein === "number" && entry.protein > 0 ? (
                        <span className="text-[11px] font-medium text-muted-foreground leading-tight font-mono">
                          P: {Math.round(entry.protein * 10) / 10}g
                        </span>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      onClick={function onDeleteClick() {
                        handleDeleteEntry(entry.id);
                      }}
                      className="text-muted-foreground hover:text-danger hover:bg-danger/10 px-2 py-1 rounded-full text-xs font-medium transition active:scale-90"
                    >
                      刪除
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* 歷史常用標籤庫抽屜 (Food Library Drawer) */}
      <FoodLibraryDrawer
        isOpen={isLibraryOpen}
        onClose={function handleCloseLibrary() {
          setIsLibraryOpen(false);
        }}
        entries={entries}
        defaultMeal={selectedMeal}
        onSelect={handleSelectFoodItem}
      />
    </div>
  );
}
