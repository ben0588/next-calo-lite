"use client";

import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { TimeframeMode } from "@/lib/trend-aggregator";

interface TrendNavPillsProps {
  mode: TimeframeMode;                            // 當前維度："week" | "month" | "year"
  onModeChange: (mode: TimeframeMode) => void;     // 切換維度模式
  periodTitle: string;                             // 當前週期標題 (如 "2026 年 9 月")
  isLatestPeriod: boolean;                         // 是否已在最新週期 (禁用「下一頁」)
  onPrev: () => void;                              // 上一週期點擊
  onNext: () => void;                              // 下一週期點擊
  onResetToday: () => void;                        // 回到當期點擊
}

/**
 * 趨勢頂部導航組 (TrendNavPills)
 * 嚴格遵循 docs/DESIGN.md 規範：
 * 1. nav-pill-group 膠囊按鈕群 (rounded-full、背景 #f8f9fa、白底微陰影 Active 項目)
 * 2. button-icon-circular 36x36px 正圓翻頁箭頭按鈕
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
  } = props;

  return (
    <div className="flex flex-col gap-2.5 shrink-0">
      {/* 上排：時間週期翻頁導航器 (標題 + 當期重置鈕 + 前後圓形箭頭) */}
      <div className="flex items-center justify-between">
        {/* 左側：當前區間標題與回到當期按鈕 */}
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-foreground tracking-tight">
            {periodTitle}
          </h2>
          {!isLatestPeriod && (
            <button
              type="button"
              onClick={onResetToday}
              title="回到今日/當期"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground bg-muted/60 hover:bg-muted px-2 py-0.5 rounded-full transition-all active:scale-95"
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
