"use client";

import { useState, useCallback, useMemo } from "react";
import { TimeframeMode, formatTimestampToDate } from "@/lib/trend-aggregator";

/**
 * 趨勢時間跨度與翻頁狀態管理 Hook (useTrendTimeframe)
 * 負責週、月、年三維度的狀態維護、翻頁計算與雙向下鑽導航
 */
export function useTrendTimeframe() {
  // 檢視維度模式："week" (週) | "month" (月) | "year" (年)
  const [mode, setMode] = useState<TimeframeMode>("week");
  // 當前瀏覽週期的基準錨定日期
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  // 使用者在圖表上選定的特定日期 (YYYY-MM-DD)
  const [selectedDate, setSelectedDate] = useState<string>(() => formatTimestampToDate(Date.now()));

  // 1. 往前翻一個週期 (上週 / 上個月 / 上一年)
  const handlePrev = useCallback(() => {
    setAnchorDate((prev) => {
      const nextDate = new Date(prev);
      if (mode === "week") {
        nextDate.setDate(prev.getDate() - 7); // 週：前推 7 天
      } else if (mode === "month") {
        nextDate.setMonth(prev.getMonth() - 1); // 月：前推 1 個月
      } else if (mode === "year") {
        nextDate.setFullYear(prev.getFullYear() - 1); // 年：前推 1 年
      }
      return nextDate;
    });
  }, [mode]);

  // 2. 往後翻一個週期 (下週 / 下個月 / 下一年)
  const handleNext = useCallback(() => {
    setAnchorDate((prev) => {
      const nextDate = new Date(prev);
      if (mode === "week") {
        nextDate.setDate(prev.getDate() + 7); // 週：後推 7 天
      } else if (mode === "month") {
        nextDate.setMonth(prev.getMonth() + 1); // 月：後推 1 個月
      } else if (mode === "year") {
        nextDate.setFullYear(prev.getFullYear() + 1); // 年：後推 1 年
      }
      return nextDate;
    });
  }, [mode]);

  // 3. 一鍵重置回今日 / 當期
  const handleResetToday = useCallback(() => {
    const now = new Date();
    setAnchorDate(now);
    setSelectedDate(formatTimestampToDate(now.getTime()));
  }, []);

  // 4. 下鑽互動：從「年趨勢」點擊某月，切換至該月份的「月趨勢」
  const drillDownToMonth = useCallback((year: number, monthIndex: number) => {
    const target = new Date(year, monthIndex, 1);
    setAnchorDate(target);
    setMode("month");
  }, []);

  // 5. 選擇圖表單日 (連動下方明細)
  const selectDate = useCallback((dateStr: string) => {
    setSelectedDate(dateStr);
  }, []);

  // 5.1 直接跳轉指定年份 (供年趨勢年份選擇下拉器使用)
  const selectYear = useCallback((year: number) => {
    setAnchorDate((prev) => {
      const nextDate = new Date(prev);
      nextDate.setFullYear(year);
      return nextDate;
    });
  }, []);

  const currentYear = anchorDate.getFullYear();

  // 6. 判定是否已達最新週期 (用於禁用「下一期」按鈕，避免瀏覽未來空白資料)
  const isLatestPeriod = useMemo(() => {
    const now = new Date();
    if (mode === "week") {
      const todayZero = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const anchorZero = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate()).getTime();
      return anchorZero >= todayZero;
    } else if (mode === "month") {
      return (
        anchorDate.getFullYear() > now.getFullYear() ||
        (anchorDate.getFullYear() === now.getFullYear() && anchorDate.getMonth() >= now.getMonth())
      );
    } else {
      return anchorDate.getFullYear() >= now.getFullYear();
    }
  }, [mode, anchorDate]);

  // 7. 計算當前週期的顯示標題 (例如 "9/11 - 9/17"、"2026 年 9 月"、"2026 年度")
  const periodTitle = useMemo(() => {
    const year = anchorDate.getFullYear();
    const month = anchorDate.getMonth() + 1;
    if (mode === "week") {
      const startD = new Date(anchorDate);
      startD.setDate(anchorDate.getDate() - 6);
      const startStr = `${startD.getMonth() + 1}/${startD.getDate()}`;
      const endStr = `${anchorDate.getMonth() + 1}/${anchorDate.getDate()}`;
      return `${startD.getFullYear() === year ? "" : `${startD.getFullYear()}年`}${startStr} - ${endStr}`;
    } else if (mode === "month") {
      return `${year} 年 ${month} 月`;
    } else {
      return `${year} 年度`;
    }
  }, [mode, anchorDate]);

  return {
    mode,
    setMode,
    anchorDate,
    selectedDate,
    periodTitle,
    isLatestPeriod,
    handlePrev,
    handleNext,
    handleResetToday,
    drillDownToMonth,
    selectDate,
    selectYear,
    currentYear,
  };
}
