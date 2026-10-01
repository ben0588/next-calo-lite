"use client";

import { useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useFlatpickr, DateRange } from "@/hooks/useFlatpickr";

interface DateNavigatorProps {
  selectedRange: DateRange;
  todayDate: string;
  onRangeChange: (newRange: DateRange) => void;
}

// 偏移日期字串 (YYYY-MM-DD)
function shiftDateString(dateStr: string, offsetDays: number): string {
  const parts = dateStr.split("-").map(Number);
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  date.setDate(date.getDate() + offsetDays);

  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const day = date.getDate().toString().padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function DateNavigator(props: DateNavigatorProps) {
  const { selectedRange, todayDate, onRangeChange } = props;

  // 接收 Flatpickr 選擇結果
  function handleFlatpickrChange(range: DateRange | null) {
    if (range) {
      onRangeChange(range);
    }
  }

  const { inputRef, clearDate, setDate } = useFlatpickr({
    defaultStartDate: selectedRange.startDate,
    defaultEndDate: selectedRange.endDate,
    onChange: handleFlatpickrChange,
  });

  const isToday =
    selectedRange.startDate === todayDate && selectedRange.endDate === todayDate;
  const isSingleDay = selectedRange.startDate === selectedRange.endDate;
  const canGoNext = selectedRange.endDate < todayDate;

  // 同步校正 Flatpickr 的 DOM 顯示值，確保「(今天)」不會在跨頁返回或初始化時被 Flatpickr 底層覆寫
  useEffect(
    function syncInputValue() {
      if (!inputRef.current) {
        return;
      }
      const targetDisplayValue = isSingleDay
        ? `${selectedRange.startDate}${isToday ? " (今天)" : ""}`
        : `${selectedRange.startDate} ~ ${selectedRange.endDate}`;

      if (inputRef.current.value !== targetDisplayValue) {
        inputRef.current.value = targetDisplayValue;
      }
    },
    [isSingleDay, isToday, selectedRange.startDate, selectedRange.endDate, inputRef]
  );

  // 前一天快捷操作
  function handlePrevDay() {
    const prev = shiftDateString(selectedRange.startDate, -1);
    const newRange = { startDate: prev, endDate: prev };
    setDate([prev, prev]);
    onRangeChange(newRange);
  }

  // 後一天快捷操作（若已是今日則不可往後）
  function handleNextDay() {
    if (selectedRange.endDate >= todayDate) {
      return;
    }
    const next = shiftDateString(selectedRange.endDate, 1);
    const newRange = { startDate: next, endDate: next };
    setDate([next, next]);
    onRangeChange(newRange);
  }

  // 清除並重置回今日
  function handleResetToday() {
    clearDate();
    const todayRange = { startDate: todayDate, endDate: todayDate };
    setDate([todayDate, todayDate]);
    onRangeChange(todayRange);
  }

  return (
    <section className="backdrop-blur-xl bg-white/80 dark:bg-zinc-900/80 border border-white/60 dark:border-white/10 rounded-2xl p-2 sm:p-2.5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col gap-2">
      {/* Apple 一體化日期導航膠囊列 */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex-1 flex items-center bg-white dark:bg-zinc-800/90 border border-black/[0.08] dark:border-white/10 rounded-full px-1 py-1 shadow-xs">
          <button
            type="button"
            onClick={handlePrevDay}
            title="前一天"
            className="h-7 w-7 flex items-center justify-center rounded-full hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-foreground transition active:scale-90 shrink-0"
          >
            <ChevronLeft className="w-4 h-4 stroke-[2]" />
          </button>

          {/* Flatpickr 綁定輸入框 */}
          <div className="flex-1 relative">
            <input
              ref={inputRef}
              type="text"
              readOnly
              value={
                isSingleDay
                  ? `${selectedRange.startDate}${isToday ? " (今天)" : ""}`
                  : `${selectedRange.startDate} ~ ${selectedRange.endDate}`
              }
              className="w-full text-center bg-transparent border-0 text-foreground font-semibold text-xs sm:text-sm focus:outline-none font-mono select-none"
            />
          </div>

          <button
            type="button"
            onClick={handleNextDay}
            disabled={!canGoNext}
            title="後一天"
            className="h-7 w-7 flex items-center justify-center rounded-full hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-foreground transition active:scale-90 disabled:opacity-30 shrink-0"
          >
            <ChevronRight className="w-4 h-4 stroke-[2]" />
          </button>
        </div>

        {/* 回到今日膠囊按鈕 */}
        <button
          type="button"
          onClick={handleResetToday}
          title="清除選取並回到今日"
          className={`h-9 px-3 rounded-full text-xs font-semibold transition active:scale-95 shrink-0 shadow-xs ${
            isToday
              ? "bg-black/[0.04] dark:bg-white/[0.06] text-muted-foreground"
              : "bg-foreground text-background hover:opacity-90"
          }`}
        >
          {isToday ? "今日" : "重置"}
        </button>
      </div>
    </section>
  );
}
