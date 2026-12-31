"use client";

import { useState, useRef } from "react";
import { RotateCcw, Check, Pencil, CopyPlus, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useCalo, CaloEntry } from "@/components/providers/calo-provider";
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

// 計算選定日期之錨定時間戳（若查詢過去單日則錨定至該日當前時分）
function resolveRecordTimestamp(selectedRange: DateRange, todayDate: string): number {
  let recordTime = Date.now();
  if (selectedRange.startDate === selectedRange.endDate && selectedRange.startDate !== todayDate) {
    const parts = selectedRange.startDate.split("-").map(Number);
    const targetDate = new Date();
    targetDate.setFullYear(parts[0], parts[1] - 1, parts[2]);
    recordTime = targetDate.getTime();
  }
  return recordTime;
}

export function HomeClient() {
  const todayDate = getTodayDateString();
  const {
    entries,
    targetCalories,
    userProfile,
    metricSettings,
    hasMounted,
    addEntry,
    updateEntry,
    deleteEntry,
    restoreEntry,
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
  const [actionToast, setActionToast] = useState<{
    message: string;
    undoEntryId?: string;
  } | null>(null);
  const actionToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    name: string;
    calories: string;
    protein: string;
    mealType: MealType;
  }>({ name: "", calories: "", protein: "", mealType: "lunch" });
  const nameInputRef = useRef<HTMLInputElement>(null);

  function showActionToast(message: string, undoEntryId?: string) {
    setActionToast({ message, undoEntryId });
    if (actionToastTimerRef.current) clearTimeout(actionToastTimerRef.current);
    actionToastTimerRef.current = setTimeout(() => {
      setActionToast(null);
    }, undoEntryId ? 5000 : 2400);
  }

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

  // 點擊快捷標籤或聯想項目自動填入表單（不主動 focus 避免行動端自動彈出虛擬鍵盤）
  function handleFoodSelect(name: string, calories: number, protein?: number) {
    setFormData({
      name,
      calories: calories.toString(),
      protein: protein && protein > 0 ? (Math.round(protein * 10) / 10).toString() : "",
    });
    setIsAutocompleteOpen(false);
  }

  // 點擊快捷標籤右側「＋」按鈕：一鍵直接記錄此食物
  async function handleQuickAddFood(name: string, calories: number, protein?: number) {
    const validProtein =
      typeof protein === "number" && !isNaN(protein) && protein > 0 && protein <= 500
        ? Math.round(protein * 10) / 10
        : undefined;
    await addEntry(
      name,
      calories,
      validProtein,
      resolveRecordTimestamp(selectedRange, todayDate),
      selectedMeal
    );
    showActionToast(`已記錄「${name}」${calories} kcal`);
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

    await addEntry(
      trimmedName,
      parsedCalories,
      validProtein,
      resolveRecordTimestamp(selectedRange, todayDate),
      selectedMeal
    );
    setFormData(INITIAL_FORM_DATA);
    setIsSubmitting(false);
  }

  // 刪除單筆紀錄（附 5 秒 Undo 復原 Toast，防止誤觸）
  async function handleDeleteEntry(entry: CaloEntry) {
    if (editingEntryId === entry.id) {
      setEditingEntryId(null);
    }
    await deleteEntry(entry.id);
    showActionToast(`已刪除「${entry.name}」`, entry.id);
  }

  // 復原剛刪除之單筆紀錄
  async function handleUndoDelete() {
    if (!actionToast?.undoEntryId) return;
    const idToRestore = actionToast.undoEntryId;
    setActionToast(null);
    if (actionToastTimerRef.current) clearTimeout(actionToastTimerRef.current);
    await restoreEntry(idToRestore);
  }

  // 再記一筆相同食物（+1 快捷複製）
  async function handleDuplicateEntry(entry: CaloEntry) {
    const entryMeal = getMealTypeForEntry(entry);
    await addEntry(
      entry.name,
      entry.calories,
      entry.protein,
      resolveRecordTimestamp(selectedRange, todayDate),
      entryMeal
    );
    showActionToast(`已再記一筆「${entry.name}」${entry.calories} kcal`);
  }

  // 開始行內編輯單筆紀錄
  function handleStartEditEntry(entry: CaloEntry) {
    setEditingEntryId(entry.id);
    setEditDraft({
      name: entry.name,
      calories: entry.calories.toString(),
      protein:
        typeof entry.protein === "number" && entry.protein > 0
          ? (Math.round(entry.protein * 10) / 10).toString()
          : "",
      mealType: getMealTypeForEntry(entry),
    });
  }

  // 儲存行內編輯
  async function handleSaveEditEntry(e: React.SubmitEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    const trimmedName = editDraft.name.trim();
    const parsedCalories = parseInt(editDraft.calories, 10);
    const parsedProtein = editDraft.protein.trim()
      ? parseFloat(editDraft.protein)
      : undefined;
    const validProtein =
      parsedProtein !== undefined &&
      !isNaN(parsedProtein) &&
      parsedProtein >= 0 &&
      parsedProtein <= 500
        ? Math.round(parsedProtein * 10) / 10
        : undefined;

    if (!trimmedName || isNaN(parsedCalories) || parsedCalories <= 0 || parsedCalories > 10000) {
      return;
    }

    await updateEntry(id, {
      name: trimmedName,
      calories: parsedCalories,
      protein: validProtein,
      mealType: editDraft.mealType,
    });
    setEditingEntryId(null);
    showActionToast(`已更新「${trimmedName}」`);
  }

  // 開啟設定彈窗並直達 TDEE 科學試算模組
  function handleOpenTdeeSettings() {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("calo_open_settings", { detail: { section: "tdee" } })
      );
    }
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
          onOpenTdee={handleOpenTdeeSettings}
          hasProfile={Boolean(userProfile)}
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
      <section className="shrink-0 backdrop-blur-2xl bg-card border border-border rounded-3xl p-4 sm:p-5 shadow-[0_8px_30px_rgba(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.35)]">
        <form onSubmit={handleAddEntry} className="flex flex-col gap-3">
          {/* 頂部三餐膠囊切換器 (依時間自動預設) */}
          <MealSegmentControl
            selectedMeal={selectedMeal}
            onSelectMeal={setSelectedMeal}
          />

          <div className="relative flex flex-col gap-1.5">
            <label htmlFor="food-name" className="text-xs font-semibold text-foreground/85 px-0.5">
              食物名稱
            </label>
            <input
              ref={nameInputRef}
              id="food-name"
              name="name"
              type="text"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={isAutocompleteOpen}
              aria-controls={isAutocompleteOpen ? "food-autocomplete-list" : undefined}
              value={formData.name}
              onChange={handleInputChange}
              onFocus={function handleFocus() {
                if (formData.name.trim().length > 0) {
                  setIsAutocompleteOpen(true);
                }
              }}
              placeholder="例如：茶葉蛋、拿鐵"
              required
              maxLength={50}          // [資安] 食物名稱長度上限，與 sanitizeFoodName 同步
              autoComplete="off"
              className="bg-surface border border-input-border/75 text-foreground placeholder:text-muted-foreground rounded-xl px-3.5 py-2 text-sm focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 transition-[border-color,box-shadow] duration-150 shadow-xs"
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
              inputRef={nameInputRef}
            />
          </div>

          {/* 常用食物快捷標籤 (Quick Chips) - 依選定餐別分流 */}
          <QuickChips
            entries={entries}
            selectedMeal={selectedMeal}
            onSelect={handleFoodSelect}
            onQuickAdd={handleQuickAddFood}
            onOpenLibrary={function handleOpen() {
              setIsLibraryOpen(true);
            }}
          />

          {/* 第二排：熱量 (50%) + 蛋白質 (50%) 左右對稱並排 */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="food-calories" className="text-xs font-semibold text-foreground/85 px-0.5">
                熱量 (kcal)
              </label>
              <input
                id="food-calories"
                name="calories"
                type="number"
                inputMode="numeric"
                value={formData.calories}
                onChange={handleInputChange}
                placeholder="例如：150"
                min="1"
                max="10000"
                step="1"
                required
                className="bg-surface border border-input-border/75 text-foreground placeholder:text-muted-foreground rounded-xl px-3.5 py-2 text-sm focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 transition-[border-color,box-shadow] duration-150 shadow-xs font-mono tabular-nums"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="food-protein" className="text-xs font-semibold text-foreground/85 px-0.5">
                蛋白質 (g) <span className="text-[11px] text-muted-foreground font-normal">(選填)</span>
              </label>
              <input
                id="food-protein"
                name="protein"
                type="number"
                inputMode="decimal"
                value={formData.protein}
                onChange={handleInputChange}
                placeholder="例如：20 或 12.5"
                min="0"
                max="500"
                step="0.1"
                className="bg-surface border border-input-border/75 text-foreground placeholder:text-muted-foreground rounded-xl px-3.5 py-2 text-sm focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 transition-[border-color,box-shadow] duration-150 shadow-xs font-mono tabular-nums"
              />
            </div>
          </div>

          {/* 第三排：操作列（按鈕幾何恆定鎖定，輸入文字不引發寬度跳動） */}
          <div className="mt-1 flex items-center gap-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-11 flex-1 bg-primary text-primary-foreground font-semibold rounded-full text-sm tracking-wide transition-[transform,opacity] duration-150 hover:opacity-90 active:scale-[0.98] shadow-sm cursor-pointer disabled:opacity-50"
            >
              記錄
            </button>
            <button
              type="button"
              onClick={handleResetForm}
              disabled={!hasFormData}
              title="清空輸入內容"
              aria-label="清空輸入內容"
              className="h-11 w-11 bg-surface-subtle hover:bg-surface-subtle-hover text-muted-foreground hover:text-foreground rounded-full text-sm transition-[transform,background-color,color,opacity] duration-150 flex items-center justify-center shrink-0 active:scale-90 cursor-pointer disabled:opacity-30 disabled:hover:bg-surface-subtle disabled:hover:text-muted-foreground disabled:active:scale-100"
            >
              <RotateCcw className="w-4 h-4 stroke-2" aria-hidden="true" />
            </button>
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
          <div className="flex-1 min-h-32 backdrop-blur-xl bg-card border border-border rounded-2xl p-6 text-center flex flex-col items-center justify-center gap-1 shadow-xs">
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
              const isEditingThis = editingEntryId === entry.id;

              if (isEditingThis) {
                return (
                  <li
                    key={entry.id}
                    className="backdrop-blur-xl bg-card border border-ring/60 rounded-2xl p-3 shadow-sm shrink-0 animate-fade-in"
                  >
                    <form
                      onSubmit={(e) => handleSaveEditEntry(e, entry.id)}
                      className="flex flex-col gap-2"
                    >
                      {/* 餐別切換列 */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex p-0.5 rounded-full bg-surface-subtle border border-border gap-0.5">
                          {(["breakfast", "lunch", "dinner"] as MealType[]).map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() =>
                                setEditDraft((prev) => ({ ...prev, mealType: m }))
                              }
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-colors ${
                                editDraft.mealType === m
                                  ? "bg-surface text-foreground font-semibold shadow-2xs"
                                  : "text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              {MEAL_LABELS[m]}
                            </button>
                          ))}
                        </div>
                        <span className="text-[11px] text-muted-foreground font-mono tabular-nums">
                          {formatTime(entry.createdAt)}
                        </span>
                      </div>

                      {/* 名稱 + 熱量 + 蛋白質 */}
                      <input
                        type="text"
                        aria-label="編輯食物名稱"
                        value={editDraft.name}
                        onChange={(e) =>
                          setEditDraft((prev) => ({ ...prev, name: e.target.value }))
                        }
                        maxLength={50}
                        required
                        className="w-full bg-surface border border-input-border/75 text-foreground rounded-xl px-3 py-1.5 text-xs focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
                      />

                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          inputMode="numeric"
                          aria-label="編輯熱量 (kcal)"
                          value={editDraft.calories}
                          onChange={(e) =>
                            setEditDraft((prev) => ({ ...prev, calories: e.target.value }))
                          }
                          placeholder="熱量 (kcal)"
                          min="1"
                          max="10000"
                          step="1"
                          required
                          className="w-full bg-surface border border-input-border/75 text-foreground rounded-xl px-3 py-1.5 text-xs font-mono tabular-nums focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
                        />
                        <input
                          type="number"
                          inputMode="decimal"
                          aria-label="編輯蛋白質 (g)"
                          value={editDraft.protein}
                          onChange={(e) =>
                            setEditDraft((prev) => ({ ...prev, protein: e.target.value }))
                          }
                          placeholder="蛋白質 (g，選填)"
                          min="0"
                          max="500"
                          step="0.1"
                          className="w-full bg-surface border border-input-border/75 text-foreground rounded-xl px-3 py-1.5 text-xs font-mono tabular-nums focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
                        />
                      </div>

                      <div className="flex items-center justify-end gap-1.5 pt-0.5">
                        <button
                          type="button"
                          onClick={() => setEditingEntryId(null)}
                          className="px-3 py-1 rounded-full text-xs text-muted-foreground hover:text-foreground hover:bg-surface-subtle transition-colors"
                        >
                          取消
                        </button>
                        <button
                          type="submit"
                          className="px-3.5 py-1 rounded-full text-xs font-semibold bg-primary text-primary-foreground hover:opacity-90 active:scale-95 transition-[transform,opacity] duration-150"
                        >
                          儲存變更
                        </button>
                      </div>
                    </form>
                  </li>
                );
              }

              return (
                <li
                  key={entry.id}
                  className="backdrop-blur-xl bg-card border border-border rounded-2xl p-3 flex items-center justify-between gap-2.5 shadow-[0_2px_12px_rgba(0,0,0,0.02)] dark:shadow-[0_2px_12px_rgba(0,0,0,0.25)] shrink-0 transition-colors"
                >
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[11px] font-semibold bg-surface-subtle text-muted-foreground px-2 py-0.5 rounded-full border border-border shrink-0">
                        {mealLabel}
                      </span>
                      <span className="font-semibold text-foreground text-sm truncate">
                        {entry.name}
                      </span>
                    </div>
                    <time className="text-xs text-muted-foreground mt-0.5 font-mono tabular-nums">
                      {formatTimestampToDate(entry.createdAt)} {formatTime(entry.createdAt)}
                    </time>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="flex flex-col items-end mr-1">
                      <span className="font-bold text-foreground text-sm leading-tight font-mono tabular-nums">
                        {entry.calories} <span className="text-xs font-normal text-muted-foreground">kcal</span>
                      </span>
                      {typeof entry.protein === "number" && entry.protein > 0 ? (
                        <span className="text-[11px] font-medium text-muted-foreground leading-tight font-mono tabular-nums">
                          P: {Math.round(entry.protein * 10) / 10}g
                        </span>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDuplicateEntry(entry)}
                      title="再記一筆相同食物 (+1)"
                      aria-label={`再記一筆 ${entry.name}`}
                      className="h-7 w-7 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-surface-subtle rounded-full transition-[transform,color,background-color] duration-150 active:scale-90"
                    >
                      <CopyPlus className="w-3.5 h-3.5 stroke-[1.9]" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStartEditEntry(entry)}
                      title="編輯此筆紀錄"
                      aria-label={`編輯 ${entry.name}`}
                      className="h-7 w-7 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-surface-subtle rounded-full transition-[transform,color,background-color] duration-150 active:scale-90"
                    >
                      <Pencil className="w-3.5 h-3.5 stroke-[1.9]" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteEntry(entry)}
                      title="刪除此筆紀錄"
                      aria-label={`刪除 ${entry.name}`}
                      className="h-7 w-7 flex items-center justify-center text-muted-foreground hover:text-danger hover:bg-danger/10 rounded-full transition-[transform,color,background-color] duration-150 active:scale-90"
                    >
                      <Trash2 className="w-3.5 h-3.5 stroke-[1.9]" aria-hidden="true" />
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

      {/* 操作即時回饋 / 刪除 5 秒復原 Toast */}
      <div role="status" aria-live="polite">
        <AnimatePresence>
          {actionToast && (
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.95 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 bg-primary text-primary-foreground px-4 py-2.5 rounded-full shadow-xl border border-border text-xs font-medium select-none"
            >
              {!actionToast.undoEntryId && (
                <Check className="w-3.5 h-3.5 text-success-fill stroke-[2.5] shrink-0" aria-hidden="true" />
              )}
              <span className="truncate max-w-52">{actionToast.message}</span>
              {actionToast.undoEntryId && (
                <>
                  <div className="w-px h-3.5 bg-primary-foreground/25" />
                  <button
                    type="button"
                    onClick={handleUndoDelete}
                    className="flex items-center gap-1 font-semibold underline underline-offset-2 hover:opacity-85 cursor-pointer active:scale-95 transition-[transform,opacity] duration-150 shrink-0"
                  >
                    <RotateCcw className="w-3 h-3 stroke-[2.2]" aria-hidden="true" />
                    <span>復原</span>
                  </button>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
