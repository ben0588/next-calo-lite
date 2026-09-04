"use client";

import { useEffect, useRef } from "react";
import flatpickr from "flatpickr";
import { MandarinTraditional } from "flatpickr/dist/l10n/zh-tw.js";
import type { Instance as FlatpickrInstance } from "flatpickr/dist/types/instance";

export interface DateRange {
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
}

interface UseFlatpickrOptions {
  defaultStartDate?: string;
  defaultEndDate?: string;
  onChange?: (range: DateRange | null) => void;
}

// 格式化 Date 物件為 YYYY-MM-DD 字串
function formatDateToString(date: Date): string {
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const day = date.getDate().toString().padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function useFlatpickr(options: UseFlatpickrOptions = {}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const fpRef = useRef<FlatpickrInstance | null>(null);
  const initialStartDateRef = useRef(options.defaultStartDate);
  const initialEndDateRef = useRef(options.defaultEndDate);
  const onChangeRef = useRef(options.onChange);

  // 在 Effect 中同步最新的 onChange 回調，杜絕在 Render 階段存取/修改 Ref，修正 react-hooks/refs「Cannot access refs during render」錯誤。
  useEffect(() => {
    onChangeRef.current = options.onChange;
  });

  useEffect(() => {
    if (!inputRef.current) {
      return;
    }

    const defaultStartDate = initialStartDateRef.current;
    const defaultEndDate = initialEndDateRef.current;

    // 初始化 Flatpickr 實例：啟用 range 模式並綁定繁體中文語系
    const fp = flatpickr(inputRef.current, {
      mode: "range",
      locale: MandarinTraditional,
      dateFormat: "Y-m-d",
      maxDate: "today", // 禁止選擇未來日期
      defaultDate: defaultStartDate
        ? [defaultStartDate, defaultEndDate || defaultStartDate]
        : undefined,
      onChange: function handleFpChange(selectedDates: Date[]) {
        if (selectedDates.length === 2 && onChangeRef.current) {
          onChangeRef.current({
            startDate: formatDateToString(selectedDates[0]),
            endDate: formatDateToString(selectedDates[1]),
          });
        }
      },
      onReady: function handleFpReady(_dates, _dateStr, instance) {
        // 在日曆浮層底部動態掛載提示資訊
        const footer = document.createElement("div");
        footer.className = "flatpickr-custom-footer";
        footer.style.padding = "8px 12px";
        footer.style.borderTop = "1px solid var(--color-border)";
        footer.style.fontSize = "11px";
        footer.style.textAlign = "center";
        footer.style.color = "var(--color-muted-foreground)";
        footer.style.backgroundColor = "var(--color-card)";
        footer.style.borderRadius = "0 0 8px 8px";
        footer.innerText = "💡 提示：單日請在同天連點兩下 ｜ 範圍請選起訖日";
        instance.calendarContainer.appendChild(footer);
      },
      onClose: function handleFpClose(selectedDates: Date[]) {
        // 若使用者僅點選一次便關閉面板，自動將起訖設為同一日（貼心單日選擇保護）
        if (selectedDates.length === 1 && onChangeRef.current) {
          const singleDate = formatDateToString(selectedDates[0]);
          onChangeRef.current({
            startDate: singleDate,
            endDate: singleDate,
          });
        }
      },
    });

    fpRef.current = fp;

    // 清理函式：元件卸載時銷毀 DOM 實例，防範記憶體洩漏
    return function cleanup() {
      if (fpRef.current) {
        fpRef.current.destroy();
        fpRef.current = null;
      }
    };
  }, []);

  // 清除當前選取日期
  function clearDate() {
    if (fpRef.current) {
      fpRef.current.clear();
      if (onChangeRef.current) {
        onChangeRef.current(null);
      }
    }
  }

  // 以程式化方式更新選取日期
  function setDate(dates: string | string[]) {
    if (fpRef.current) {
      fpRef.current.setDate(dates, true);
    }
  }

  return {
    inputRef,
    clearDate,
    setDate,
    fpInstance: fpRef,
  };
}
