"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, ChevronDown } from "lucide-react";
import { TimeframeMode } from "@/lib/trend-aggregator";

interface TrendNavPillsProps {
  mode: TimeframeMode;                            // 當前維度："week" | "month" | "year"
  onModeChange: (mode: TimeframeMode) => void;     // 切換維度模式
  periodTitle: string;                             // 當前週期標題 (如 "2026 年 9 月")
  isLatestPeriod: boolean;                         // 是否已在最新週期 (禁用「下一頁」)
  onPrev: () => void;                              // 上一週期點擊
  onNext: () => void;                              // 下一週期點擊
  onResetToday: () => void;                        // 回到當期點擊
  availableYears?: number[];                       // 可選年份清單
  onSelectYear?: (year: number) => void;           // 選擇年份回呼
  currentYear?: number;                            // 當前選取年份
}

/**
 * 趨勢頂部導航組 (TrendNavPills)
 * 嚴格遵循 docs/DESIGN.md 與 .agnets/skills/ui-ux/SKILL.md 規範：
 * 1. nav-pill-group 膠囊按鈕群
 * 2. button-icon-circular 36x36px 正圓翻頁箭頭按鈕
 * 3. 年模式支援無障礙下拉選擇器（支援 Escape 關閉與狀態完整性）
 */
export function TrendNavPills(props: TrendNavPillsProps) {
  const {
    mode,
    onModeChange,
    periodTitle,
    isLatestPeriod,
    onPrev,
    onNext,
    onResetToday,
    availableYears,
    onSelectYear,
    currentYear = new Date().getFullYear(),
  } = props;

  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // 預設提供至少從 2024 至今年度的年份清單
  const thisYear = new Date().getFullYear();
  const yearsList = availableYears && availableYears.length > 0
    ? availableYears
    : Array.from({ length: Math.max(3, thisYear - 2024 + 1) }, (_, i) => thisYear - i);

  // 點選外部關閉選單
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsYearDropdownOpen(false);
      }
    }
    if (isYearDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isYearDropdownOpen]);

  // 鍵盤 Escape 支援 (遵循 ui-ux SKILL 規範)
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsYearDropdownOpen(false);
      }
    }
    if (isYearDropdownOpen) {
      document.addEventListener("keydown", handleKeyDown);
      return () => document.removeEventListener("keydown", handleKeyDown);
    }
  }, [isYearDropdownOpen]);

  return (
    <div className="flex flex-col gap-2.5 shrink-0">
      {/* 上排：時間週期翻頁導航器 (標題 + 當期重置鈕 + 前後圓形箭頭) */}
      <div className="flex items-center justify-between">
        {/* 左側：當前區間標題與回到當期按鈕 */}
        <div className="flex items-center gap-2">
          {mode === "year" && onSelectYear ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setIsYearDropdownOpen((prev) => !prev)}
                className="inline-flex items-center gap-1 text-sm font-semibold text-foreground tracking-tight hover:text-primary transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-md px-1.5 py-1 -ml-1 cursor-pointer select-none"
                aria-haspopup="listbox"
                aria-expanded={isYearDropdownOpen}
                title="點擊切換年份"
              >
                <span>{periodTitle}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 stroke-[2] text-muted-foreground transition-transform duration-150 ${
                    isYearDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {/* 年份下拉彈出選單 (語意化 Token，無硬編碼色值) */}
              {isYearDropdownOpen && (
                <div
                  role="listbox"
                  className="absolute left-0 top-full mt-1.5 z-50 min-w-[124px] bg-card border border-border rounded-xl shadow-lg p-1 animate-in fade-in zoom-in-95 duration-100"
                >
                  <div className="text-[10px] font-mono text-muted-foreground px-2.5 py-1 border-b border-border/50 mb-1 select-none">
                    選擇年份
                  </div>
                  <div className="max-h-48 overflow-y-auto no-scrollbar flex flex-col gap-0.5">
                    {yearsList.map((y) => {
                      const isSelected = y === currentYear;
                      return (
                        <button
                          key={y}
                          type="button"
                          onClick={() => {
                            onSelectYear(y);
                            setIsYearDropdownOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-mono transition-colors cursor-pointer select-none ${
                            isSelected
                              ? "bg-foreground text-background font-semibold"
                              : "text-foreground hover:bg-muted active:bg-muted/80"
                          }`}
                        >
                          <span>{y} 年</span>
                          {isSelected && <span className="text-[10px]">•</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <h2 className="text-sm font-semibold text-foreground tracking-tight">
              {periodTitle}
            </h2>
          )}

          {!isLatestPeriod && (
            <button
              type="button"
              onClick={onResetToday}
              title="回到今日/當期"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground bg-muted/60 hover:bg-muted px-2 py-0.5 rounded-full transition-all active:scale-95 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3 stroke-[1.8]" />
              <span>當期</span>
            </button>
          )}
        </div>

        {/* 右側：36x36px 正圓翻頁按鈕 (符合 Cal.com button-icon-circular 規範) */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onPrev}
            title="前一週期"
            className="h-8 w-8 flex items-center justify-center rounded-full bg-card border border-border text-muted-foreground hover:text-foreground hover:border-foreground/30 hover:bg-muted/50 transition-all active:scale-95 shadow-2xs"
          >
            <ChevronLeft className="w-4 h-4 stroke-[1.8]" />
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={isLatestPeriod}
            title={isLatestPeriod ? "已是最新週期" : "後一週期"}
            className={`h-8 w-8 flex items-center justify-center rounded-full bg-card border border-border text-muted-foreground transition-all shadow-2xs ${
              isLatestPeriod
                ? "opacity-35 cursor-not-allowed"
                : "hover:text-foreground hover:border-foreground/30 hover:bg-muted/50 active:scale-95"
            }`}
          >
            <ChevronRight className="w-4 h-4 stroke-[1.8]" />
          </button>
        </div>
      </div>

      {/* 下排：Cal.com 標誌性 nav-pill-group 膠囊切換器 (週 / 月 / 年) */}
      <div className="inline-flex p-1 bg-muted/70 border border-border/80 rounded-full w-full justify-between shadow-2xs">
        <button
          type="button"
          onClick={() => onModeChange("week")}
          className={`flex-1 py-1.5 px-3 rounded-full text-xs font-medium transition-all text-center ${
            mode === "week"
              ? "bg-card text-foreground font-semibold shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          週趨勢 (7D)
        </button>
        <button
          type="button"
          onClick={() => onModeChange("month")}
          className={`flex-1 py-1.5 px-3 rounded-full text-xs font-medium transition-all text-center ${
            mode === "month"
              ? "bg-card text-foreground font-semibold shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          月趨勢 (Month)
        </button>
        <button
          type="button"
          onClick={() => onModeChange("year")}
          className={`flex-1 py-1.5 px-3 rounded-full text-xs font-medium transition-all text-center ${
            mode === "year"
              ? "bg-card text-foreground font-semibold shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          年趨勢 (Year)
        </button>
      </div>
    </div>
  );
}
