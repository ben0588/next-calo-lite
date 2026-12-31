"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, ChevronDown } from "lucide-react";

interface TrendSummaryCardProps {
  activeDaysCount: number;
  totalDiff: number;
  avgCalories: number;
  onTrackDaysCount: number;
  avgProtein?: number;
  targetProteinRange?: { min: number; max: number } | null;
  periodTitle?: string;
  mode?: "week" | "month" | "year";
  // 週期翻頁與年份下拉回呼
  isLatestPeriod?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  onResetToday?: () => void;
  availableYears?: number[];
  onSelectYear?: (year: number) => void;
  currentYear?: number;
}

export function TrendSummaryCard(props: TrendSummaryCardProps) {
  const {
    activeDaysCount,
    totalDiff,
    avgCalories,
    onTrackDaysCount,
    avgProtein,
    targetProteinRange,
    periodTitle = "當期",
    mode = "week",
    isLatestPeriod = true,
    onPrev,
    onNext,
    onResetToday,
    availableYears,
    onSelectYear,
    currentYear = new Date().getFullYear(),
  } = props;

  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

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

  // 鍵盤 Escape 支援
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

  const isDeficit = totalDiff < 0; // 赤字（吃比目標少）
  const isSurplus = totalDiff > 0; // 盈餘（吃比目標多）
  const absDiff = Math.abs(totalDiff);
  const avgSurplus = isSurplus && activeDaysCount > 0 ? Math.round(absDiff / activeDaysCount) : 0;

  // 體脂代謝計算：每 7700 kcal 約等於 1kg 體脂 (四捨五入兩位小數)
  const rawFatLossKg = isDeficit ? absDiff / 7700 : 0;
  const fatLossKgDisplay =
    rawFatLossKg > 0 && rawFatLossKg < 0.01
      ? "< 0.01"
      : rawFatLossKg.toFixed(2);

  // 統一頂部標題列：一體成型膠囊盒 + 回當期 (ml-2 安全間距) + 記錄日徽章
  const renderHeader = () => (
    <div className="flex items-center justify-between gap-1.5 pb-2 border-b border-border/60 h-8">
      <div className="flex items-center min-w-0">
        {/* 一體成型翻頁導覽膠囊盒 (Pill Wrapper) */}
        <div className="inline-flex items-center bg-muted/60 border border-border/80 rounded-full p-0.5 shadow-2xs">
          {onPrev && (
            <button
              type="button"
              onClick={onPrev}
              title="前一週期"
              aria-label="前一週期"
              className="h-6 w-6 flex items-center justify-center rounded-full hover:bg-surface text-foreground transition-[transform,background-color] duration-150 active:scale-95 shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5 stroke-2" aria-hidden="true" />
            </button>
          )}

          <div className="min-w-28 px-1.5 h-6 flex items-center justify-center shrink-0">
            {mode === "year" && onSelectYear ? (
              <div className="relative w-full flex items-center justify-center" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsYearDropdownOpen((prev) => !prev)}
                  className="h-6 inline-flex items-center justify-center gap-1 text-xs font-semibold text-foreground font-mono tabular-nums tracking-tight hover:text-accent transition-colors rounded-full px-1.5 cursor-pointer select-none"
                  aria-haspopup="listbox"
                  aria-expanded={isYearDropdownOpen}
                  title="點擊切換年份"
                >
                  <span>{periodTitle}</span>
                  <ChevronDown
                    className={`w-3 h-3 stroke-2 text-muted-foreground transition-transform duration-150 ${
                      isYearDropdownOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {/* 年份下拉清單 */}
                {isYearDropdownOpen && (
                  <div
                    role="listbox"
                    className="absolute left-1/2 -translate-x-1/2 top-full mt-1.5 z-50 min-w-27.5 bg-card-solid border border-border rounded-xl shadow-lg p-1 origin-top animate-popover-enter"
                  >
                    <div className="max-h-44 overflow-y-auto overscroll-contain no-scrollbar flex flex-col gap-0.5">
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
                            className={`w-full flex items-center justify-between px-2 py-1 rounded-md text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                              isSelected
                                ? "bg-primary text-primary-foreground font-semibold"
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
              <span className="h-6 flex items-center justify-center text-xs font-semibold text-foreground tracking-tight font-mono tabular-nums select-none">
                {periodTitle}
              </span>
            )}
          </div>

          {onNext && (
            <button
              type="button"
              onClick={onNext}
              disabled={isLatestPeriod}
              title={isLatestPeriod ? "已是最新週期" : "後一週期"}
              aria-label={isLatestPeriod ? "已是最新週期" : "後一週期"}
              className={`h-6 w-6 flex items-center justify-center rounded-full transition-[transform,background-color,opacity] duration-150 active:scale-95 shrink-0 ${
                isLatestPeriod
                  ? "opacity-30 cursor-not-allowed"
                  : "hover:bg-surface text-foreground cursor-pointer"
              }`}
            >
              <ChevronRight className="w-3.5 h-3.5 stroke-2" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* 當期快捷膠囊 (與翻頁膠囊保持 ml-2 / 8px 獨立呼吸間距，徹底根除沾黏) */}
        {!isLatestPeriod && onResetToday && (
          <button
            type="button"
            onClick={onResetToday}
            title="回到當期"
            className="inline-flex items-center gap-1 text-[10px] font-semibold text-primary-foreground bg-primary hover:opacity-90 px-2 py-0.5 rounded-full transition-[transform,opacity] duration-150 active:scale-95 shrink-0 shadow-2xs ml-2 cursor-pointer animate-fade-in"
          >
            <RotateCcw className="w-2.5 h-2.5 stroke-2" aria-hidden="true" />
            <span>當期</span>
          </button>
        )}
      </div>

      {/* 右側：記錄天數徽章 */}
      <span className="text-[10px] font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-full font-mono shrink-0">
        {activeDaysCount === 0 ? "未有記錄" : `已記 ${activeDaysCount} 天`}
      </span>
    </div>
  );

  return (
    <section className="bg-card border border-border rounded-xl p-3 flex flex-col gap-2 shadow-[0_1px_2px_rgba(0,0,0,0.03)] shrink-0">
      {/* 1. 統一整合之日期翻頁標題列 */}
      {renderHeader()}

      {/* 2. 核心數據呈現區 (固定 min-h-29，翻頁切換空/未滿3天/完整週期時下方圖表 0px 垂直抖動) */}
      <div className="min-h-29 flex flex-col justify-between">
        {activeDaysCount === 0 ? (
          <div className="flex-1 flex items-center">
            <p className="text-xs text-muted-foreground leading-relaxed py-2">
              此週期內尚無飲食紀錄，至首頁記錄飲食即可掌握代謝走勢！
            </p>
          </div>
        ) : activeDaysCount < 3 ? (
          <div className="flex-1 flex flex-col justify-between gap-2">
            <p className="text-xs text-muted-foreground leading-relaxed">
              起步良好！持續記錄滿 3 天即可解鎖體脂代謝推估與動態總結。
            </p>

            <div className="grid grid-cols-3 gap-2 pt-2.5 mt-1 border-t border-border/50 text-xs">
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] text-muted-foreground">日均熱量</span>
                <span className="font-semibold text-foreground font-mono tabular-nums">
                  {avgCalories} <span className="text-[10px] font-normal text-muted-foreground">kcal</span>
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] text-muted-foreground">達標天數</span>
                <span className="font-semibold text-success font-mono tabular-nums">
                  {onTrackDaysCount}/{activeDaysCount} <span className="text-[10px] font-normal text-muted-foreground">天</span>
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <span>日均蛋白</span>
                  {targetProteinRange && targetProteinRange.min > 0 && (
                    <span className="text-[10px] text-muted-foreground font-normal truncate font-mono tabular-nums">
                      ({targetProteinRange.min}~{targetProteinRange.max}g)
                    </span>
                  )}
                </div>
                <span className="font-semibold text-foreground font-mono tabular-nums">
                  {avgProtein && avgProtein > 0 ? `${avgProtein} g` : "-"}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col justify-between gap-2">
            {/* Hero 大字區 */}
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-1.5">
                <span
                  className={`text-2xl font-semibold tracking-tight font-mono tabular-nums ${
                    isDeficit
                      ? "text-success"
                      : isSurplus
                      ? "text-danger"
                      : "text-foreground"
                  }`}
                >
                  {isDeficit ? `-${absDiff}` : isSurplus ? `+${absDiff}` : "±0"}
                </span>
                <span className="text-xs text-muted-foreground font-mono">
                  kcal {isDeficit ? "缺口" : isSurplus ? "盈餘" : "持平"}
                </span>
              </div>

              {isDeficit && (
                <span className="inline-flex items-center text-xs font-semibold text-success bg-success/10 px-2 py-0.5 rounded-full font-mono tabular-nums">
                  ≈ 代謝 {fatLossKgDisplay} kg 體脂
                </span>
              )}
            </div>

            {/* 單行心理回饋 */}
            <p className="text-xs text-muted-foreground leading-normal">
              {isDeficit ? (
                <>
                  相當於代謝約 <span className="font-semibold text-foreground font-mono tabular-nums">{fatLossKgDisplay} kg</span> 體脂，節奏優秀！
                </>
              ) : isSurplus ? (
                avgSurplus <= 300
                  ? "整體波動不大，隨日常活動自然平衡即可！"
                  : "這段時間餐點較豐盛，未來幾餐多補充原型蛋白質與蔬菜！"
              ) : (
                "攝取量與目標熱量完美吻合，維持理想平衡！"
              )}
            </p>

            {/* 3 欄指標 */}
            <div className="grid grid-cols-3 gap-2 pt-2.5 mt-1 border-t border-border/50 text-xs">
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] text-muted-foreground">日均熱量</span>
                <span className="font-semibold text-foreground font-mono tabular-nums">
                  {avgCalories} <span className="text-[10px] font-normal text-muted-foreground">kcal</span>
                </span>
              </div>

              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] text-muted-foreground">
                  {mode === "year" ? "年度達標率" : "達標天數"}
                </span>
                <span className="font-semibold text-success font-mono tabular-nums">
                  {onTrackDaysCount}/{activeDaysCount}{" "}
                  <span className="text-[10px] font-normal text-muted-foreground">
                    {mode === "year" && activeDaysCount > 0
                      ? `(${Math.round((onTrackDaysCount / activeDaysCount) * 100)}%)`
                      : "天"}
                  </span>
                </span>
              </div>

              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <span>日均蛋白</span>
                  {targetProteinRange && targetProteinRange.min > 0 && (
                    <span className="text-[10px] text-muted-foreground font-normal truncate font-mono tabular-nums">
                      ({targetProteinRange.min}~{targetProteinRange.max}g)
                    </span>
                  )}
                </div>
                <span className="font-semibold text-foreground font-mono tabular-nums">
                  {avgProtein && avgProtein > 0 ? `${avgProtein} g` : "-"}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
