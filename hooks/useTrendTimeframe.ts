"use client";

import { useState, useCallback, useMemo, useEffect } from "react";
import { TimeframeMode, formatTimestampToDate } from "@/lib/trend-aggregator";

const VALID_MODES: ReadonlySet<string> = new Set(["week", "month", "year"]);
const DATE_PARAM_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function parseDateParam(dateStr: string | null): Date | null {
  if (!dateStr || !DATE_PARAM_REGEX.test(dateStr)) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  if (y < 2020 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const parsed = new Date(y, m - 1, d);
  if (
    parsed.getFullYear() !== y ||
    parsed.getMonth() !== m - 1 ||
    parsed.getDate() !== d
  ) {
    return null;
  }
  return parsed;
}

function readUrlState(): {
  mode: TimeframeMode;
  anchorDate: Date;
  selectedDate: string;
} | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const rawMode = params.get("mode");
  const rawDate = params.get("date");
  if (!rawMode && !rawDate) return null;

  const mode: TimeframeMode =
    rawMode && VALID_MODES.has(rawMode) ? (rawMode as TimeframeMode) : "week";
  const parsedDate = parseDateParam(rawDate) ?? new Date();
  return {
    mode,
    anchorDate: parsedDate,
    selectedDate: formatTimestampToDate(parsedDate.getTime()),
  };
}

function syncUrlQuery(
  nextMode: TimeframeMode,
  nextDateStr: string,
  historyAction: "push" | "replace" = "replace"
) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  const todayStr = formatTimestampToDate(Date.now());

  if (nextMode === "week" && nextDateStr === todayStr) {
    url.searchParams.delete("mode");
    url.searchParams.delete("date");
  } else {
    url.searchParams.set("mode", nextMode);
    url.searchParams.set("date", nextDateStr);
  }

  const nextHref = `${url.pathname}${url.search}${url.hash}`;
  const currentHref = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (nextHref === currentHref) return;

  if (historyAction === "push") {
    window.history.pushState(null, "", nextHref);
  } else {
    window.history.replaceState(null, "", nextHref);
  }
}

/**
 * 趨勢時間跨度與翻頁狀態管理 Hook (useTrendTimeframe)
 * 負責週、月、年三維度的狀態維護、翻頁計算、雙向下鑽導航與 URL 查詢參數同步 (?mode=...&date=...)
 */
export function useTrendTimeframe() {
  // 檢視維度模式："week" (週) | "month" (月) | "year" (年)
  const [mode, setModeState] = useState<TimeframeMode>("week");
  // 當前瀏覽週期的基準錨定日期
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  // 使用者在圖表上選定的特定日期 (YYYY-MM-DD)
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    formatTimestampToDate(Date.now())
  );

  // 掛載後自 URL 查詢參數還原狀態，並監聽瀏覽器上一頁／下一頁 (popstate)
  useEffect(() => {
    function hydrateFromUrl() {
      const urlState = readUrlState();
      if (urlState) {
        setModeState(urlState.mode);
        setAnchorDate(urlState.anchorDate);
        setSelectedDate(urlState.selectedDate);
      } else {
        const now = new Date();
        setModeState("week");
        setAnchorDate(now);
        setSelectedDate(formatTimestampToDate(now.getTime()));
      }
    }

    // 僅當網址帶有查詢參數時覆寫預設今日週視圖
    if (readUrlState()) {
      hydrateFromUrl();
    }

    window.addEventListener("popstate", hydrateFromUrl);
    return () => window.removeEventListener("popstate", hydrateFromUrl);
  }, []);

  // 切換維度模式並寫入歷史紀錄（支援瀏覽器返回鍵回上一維度）
  const setMode = useCallback(
    (nextMode: TimeframeMode) => {
      setModeState(nextMode);
      syncUrlQuery(nextMode, selectedDate, "push");
    },
    [selectedDate]
  );

  // 1. 往前翻一個週期 (上週 / 上個月 / 上一年)
  const handlePrev = useCallback(() => {
    setAnchorDate((prev) => {
      const nextDate = new Date(prev);
      if (mode === "week") {
        nextDate.setDate(prev.getDate() - 7);
      } else if (mode === "month") {
        nextDate.setMonth(prev.getMonth() - 1);
      } else if (mode === "year") {
        nextDate.setFullYear(prev.getFullYear() - 1);
      }
      const nextStr = formatTimestampToDate(nextDate.getTime());
      setSelectedDate(nextStr);
      syncUrlQuery(mode, nextStr, "replace");
      return nextDate;
    });
  }, [mode]);

  // 2. 往後翻一個週期 (下週 / 下個月 / 下一年)
  const handleNext = useCallback(() => {
    setAnchorDate((prev) => {
      const nextDate = new Date(prev);
      if (mode === "week") {
        nextDate.setDate(prev.getDate() + 7);
      } else if (mode === "month") {
        nextDate.setMonth(prev.getMonth() + 1);
      } else if (mode === "year") {
        nextDate.setFullYear(prev.getFullYear() + 1);
      }
      const nextStr = formatTimestampToDate(nextDate.getTime());
      setSelectedDate(nextStr);
      syncUrlQuery(mode, nextStr, "replace");
      return nextDate;
    });
  }, [mode]);

  // 3. 一鍵重置回今日 / 當期
  const handleResetToday = useCallback(() => {
    const now = new Date();
    const todayStr = formatTimestampToDate(now.getTime());
    setAnchorDate(now);
    setSelectedDate(todayStr);
    syncUrlQuery(mode, todayStr, "replace");
  }, [mode]);

  // 4. 下鑽互動：從「年趨勢」點擊某月，切換至該月份的「月趨勢」
  const drillDownToMonth = useCallback((year: number, monthIndex: number) => {
    const target = new Date(year, monthIndex, 1);
    const targetStr = formatTimestampToDate(target.getTime());
    setAnchorDate(target);
    setSelectedDate(targetStr);
    setModeState("month");
    syncUrlQuery("month", targetStr, "push");
  }, []);

  // 5. 選擇圖表單日 (連動下方明細並同步 URL)
  const selectDate = useCallback(
    (dateStr: string) => {
      setSelectedDate(dateStr);
      syncUrlQuery(mode, dateStr, "replace");
    },
    [mode]
  );

  // 5.1 直接跳轉指定年份 (供年趨勢年份選擇下拉器使用)
  const selectYear = useCallback(
    (year: number) => {
      setAnchorDate((prev) => {
        const nextDate = new Date(prev);
        nextDate.setFullYear(year);
        const nextStr = formatTimestampToDate(nextDate.getTime());
        setSelectedDate(nextStr);
        syncUrlQuery(mode, nextStr, "replace");
        return nextDate;
      });
    },
    [mode]
  );

  const currentYear = anchorDate.getFullYear();

  // 6. 判定是否已達最新週期 (用於禁用「下一期」按鈕，避免瀏覽未來空白資料)
  const isLatestPeriod = useMemo(() => {
    const now = new Date();
    if (mode === "week") {
      const todayZero = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
      ).getTime();
      const anchorZero = new Date(
        anchorDate.getFullYear(),
        anchorDate.getMonth(),
        anchorDate.getDate()
      ).getTime();
      return anchorZero >= todayZero;
    } else if (mode === "month") {
      return (
        anchorDate.getFullYear() > now.getFullYear() ||
        (anchorDate.getFullYear() === now.getFullYear() &&
          anchorDate.getMonth() >= now.getMonth())
      );
    } else {
      return anchorDate.getFullYear() >= now.getFullYear();
    }
  }, [mode, anchorDate]);

  // 7. 計算當前週期的顯示標題 (風格 A：統一數字斜線極簡格式，例如 "9/11 - 9/17"、"2026 / 09"、"2026")
  const periodTitle = useMemo(() => {
    const year = anchorDate.getFullYear();
    const month = anchorDate.getMonth() + 1;
    if (mode === "week") {
      const startD = new Date(anchorDate);
      startD.setDate(anchorDate.getDate() - 6);
      const startStr = `${startD.getMonth() + 1}/${startD.getDate()}`;
      const endStr = `${anchorDate.getMonth() + 1}/${anchorDate.getDate()}`;
      return `${startStr} - ${endStr}`;
    } else if (mode === "month") {
      return `${year} / ${month.toString().padStart(2, "0")}`;
    } else {
      return `${year}`;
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
