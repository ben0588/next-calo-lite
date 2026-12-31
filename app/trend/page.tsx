"use client";

import { useState, useMemo } from "react";
import { Calendar, ChevronRight, Scale, Ruler } from "lucide-react";
import { useCalo, CaloEntry } from "@/components/providers/calo-provider";
import { MicroTrend } from "@/components/micro-trend";
import { TrendSummaryCard } from "@/components/trend-summary-card";
import { TrendNavPills } from "@/components/trend/trend-nav-pills";
import { MonthlyBarChart } from "@/components/trend/monthly-bar-chart";
import { YearlyBarChart } from "@/components/trend/yearly-bar-chart";
import { PageTransition } from "@/components/ui/page-transition";
import { useTrendTimeframe } from "@/hooks/useTrendTimeframe";
import {
  aggregateWeeklyTrend,
  aggregateMonthlyTrend,
  aggregateYearlyTrend,
  formatTimestampToDate,
} from "@/lib/trend-aggregator";
import { calculateProteinRange } from "@/lib/tdee";

/**
 * 趨勢分析主頁面 (TrendPage)
 * 支援「週 / 月 / 年」多維度切換、雙向下鑽互動（年鑽月、月鑽日）與指標卡動態聯動
 */
export default function TrendPage() {
  // 從全域 Provider 取得飲食資料、目標熱量、身體指標與使用者身體參數
  const { entries, targetCalories, userProfile, metrics, metricSettings, hasMounted } = useCalo();

  // 時間跨度導航狀態管理 (管理週/月/年模式與翻頁)
  const {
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
  } = useTrendTimeframe();

  // 計算歷史資料涵蓋之可選年份清單 (預設包含 2024 至目前年份)
  const availableYears = useMemo(() => {
    const years = new Set<number>();
    const thisYear = new Date().getFullYear();
    years.add(thisYear);
    years.add(2024);
    years.add(2025);
    years.add(2026);
    for (const e of entries) {
      years.add(new Date(e.createdAt).getFullYear());
    }
    for (const m of metrics) {
      const y = parseInt(m.date.split("-")[0], 10);
      if (!isNaN(y)) years.add(y);
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [entries, metrics]);

  // 取得今日日期字串 (透過 useState lazy initializer 維持 React 純淨原則)
  const [todayDate] = useState(() => formatTimestampToDate(Date.now()));

  // 取得使用者身體參數之蛋白質建議範圍
  const targetProteinRange = useMemo(
    function getProteinRange() {
      if (!userProfile) return null;
      return calculateProteinRange(userProfile.weight, userProfile.activityLevel);
    },
    [userProfile]
  );

  // 1. 聚合週趨勢數據 (近 7 日每日資料與週統計)
  const weeklyData = useMemo(() => {
    return aggregateWeeklyTrend(entries, anchorDate, selectedDate, targetCalories);
  }, [entries, anchorDate, selectedDate, targetCalories]);

  // 2. 聚合月趨勢數據 (當月 28~31 日每日資料與月統計)
  const monthlyData = useMemo(() => {
    const year = anchorDate.getFullYear();
    const month = anchorDate.getMonth() + 1;
    return aggregateMonthlyTrend(entries, year, month, selectedDate, targetCalories);
  }, [entries, anchorDate, selectedDate, targetCalories]);

  // 3. 聚合年趨勢數據 (全年度 12 個月份的月均數據與年統計)
  const yearlyData = useMemo(() => {
    const year = anchorDate.getFullYear();
    return aggregateYearlyTrend(entries, year, targetCalories);
  }, [entries, anchorDate, targetCalories]);

  // 4. 當前生效的統計指標 (隨週/月/年動態指向對應統計)
  const currentStats = useMemo(() => {
    if (mode === "week") return weeklyData.stats;
    if (mode === "month") return monthlyData.stats;
    return yearlyData.stats;
  }, [mode, weeklyData.stats, monthlyData.stats, yearlyData.stats]);

  // 5. 篩選目前選取日期的餐點明細紀錄
  const selectedDayEntries = useMemo(
    function filterSelectedDayEntries(): CaloEntry[] {
      return entries
        .filter(function isSameDate(item) {
          return formatTimestampToDate(item.createdAt) === selectedDate;
        })
        .sort(function sortByTime(a, b) {
          return b.createdAt - a.createdAt; // 晚記錄的排在前面
        });
    },
    [entries, selectedDate]
  );

  // 計算選定日期的總熱量
  const selectedDayTotalCalories = useMemo(
    function calculateDayTotal() {
      return selectedDayEntries.reduce(function sum(total, item) {
        return total + item.calories;
      }, 0);
    },
    [selectedDayEntries]
  );

  // 計算選定日期的總蛋白質 (四捨五入至小數點後 1 位防浮點數誤差)
  const selectedDayTotalProtein = useMemo(
    function calculateDayTotalProtein() {
      const rawSum = selectedDayEntries.reduce(function sum(total, item) {
        return total + (item.protein || 0);
      }, 0);
      return Math.round(rawSum * 10) / 10;
    },
    [selectedDayEntries]
  );

  // 選取日期的身體指標紀錄
  const selectedDayMetric = useMemo(
    function getSelectedMetric() {
      return metrics.find(function match(m) {
        return m.date === selectedDate && !m.deletedAt;
      });
    },
    [metrics, selectedDate]
  );

  // 水合保護：未掛載完成前呈現主體骨架屏
  if (!hasMounted) {
    return (
      <PageTransition>
        <div className="h-full flex flex-col gap-3 min-h-0 animate-pulse">
          <div className="h-10 bg-card border border-border rounded-xl shrink-0" />
          <div className="h-20 bg-card border border-border rounded-xl shrink-0" />
          <div className="h-44 bg-card border border-border rounded-xl shrink-0" />
          <div className="flex-1 bg-card/60 border border-border rounded-xl min-h-0" />
        </div>
      </PageTransition>
    );
  }

  const isSelectedDateOver = selectedDayTotalCalories > targetCalories;

  return (
    <PageTransition>
      <div className="h-full flex flex-col gap-3 min-h-0 overflow-y-auto no-scrollbar">
      {/* 頂部極簡導覽列：左側返回 + 右側週月年切換膠囊 */}
      <TrendNavPills
        mode={mode}
        onModeChange={setMode}
        backHref="/"
        backLabel="返回紀錄"
      />

      {/* 動態成果主卡片 (頂部直接內嵌週期翻頁與年份下拉，解決日期重複問題) */}
      <TrendSummaryCard
        activeDaysCount={currentStats.activeDaysCount}
        totalDiff={currentStats.totalDiff}
        avgCalories={currentStats.avgCalories}
        onTrackDaysCount={currentStats.onTrackDaysCount}
        avgProtein={currentStats.avgProtein}
        targetProteinRange={targetProteinRange}
        periodTitle={periodTitle}
        mode={mode}
        isLatestPeriod={isLatestPeriod}
        onPrev={handlePrev}
        onNext={handleNext}
        onResetToday={handleResetToday}
        availableYears={availableYears}
        onSelectYear={selectYear}
        currentYear={currentYear}
      />

      {/* 核心圖表區域：依模式動態渲染週 (MicroTrend)、月 (MonthlyBarChart)、年 (YearlyBarChart)，固定等高 268px 防抖 */}
      <section className="shrink-0 h-67">
        {mode === "week" && (
          <MicroTrend
            entries={entries}
            targetCalories={targetCalories}
            selectedDate={selectedDate}
            onSelectDate={selectDate}
            anchorDate={anchorDate}
          />
        )}

        {mode === "month" && (
          <MonthlyBarChart
            days={monthlyData.days}
            targetCalories={targetCalories}
            selectedDate={selectedDate}
            onSelectDate={selectDate}
            metrics={metrics}
            metricSettings={metricSettings}
            year={anchorDate.getFullYear()}
            month={anchorDate.getMonth() + 1}
          />
        )}

        {mode === "year" && (
          <YearlyBarChart
            months={yearlyData.months}
            targetCalories={targetCalories}
            onSelectMonth={(monthIdx) => drillDownToMonth(anchorDate.getFullYear(), monthIdx)}
            metrics={metrics}
            metricSettings={metricSettings}
            year={anchorDate.getFullYear()}
          />
        )}
      </section>

      {/* 下方飲食明細區塊 */}
      <section className="flex-1 bg-card border border-border rounded-xl p-3.5 flex flex-col min-h-0 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        {mode === "year" ? (
          /* 年視圖下的下鑽引導說明 (引導使用者點選月份) */
          <div className="flex-1 flex flex-col items-center justify-center p-4 text-center text-muted-foreground gap-1.5">
            <div className="h-9 w-9 rounded-full bg-muted/60 flex items-center justify-center text-foreground mb-1">
              <Calendar className="w-4.5 h-4.5 stroke-[1.8]" />
            </div>
            <span className="text-xs font-semibold text-foreground">年度宏觀統計檢視中</span>
            <p className="text-[11px] text-muted-foreground max-w-60 leading-relaxed">
              點擊上方圖表的任一月份柱體，即可快速下鑽深入該月的每日飲食節奏與餐點明細！
            </p>
            <div className="flex items-center gap-1 text-[10px] text-primary mt-1 font-medium">
              <span>點擊月份直達月趨勢</span>
              <ChevronRight className="w-3 h-3 stroke-2" />
            </div>
          </div>
        ) : (
          /* 週與月視圖下的選取日餐點明細清單 */
          <>
            {/* 明細標題與選取日總結（內嵌體態 Badge，消除獨立橫列以最大化食物清單高度） */}
            <div className="flex items-center justify-between pb-2 border-b border-border/70 mb-2 gap-2">
              <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                <span className="text-xs font-semibold text-card-foreground shrink-0">
                  {selectedDate === todayDate ? "今日飲食明細" : `${selectedDate} 飲食明細`}
                </span>

                {/* 當日身體指標微型標籤 (若當日有記錄體重或腰圍) */}
                {selectedDayMetric && (typeof selectedDayMetric.weightKg === "number" || typeof selectedDayMetric.waistCm === "number") && (
                  <div className="inline-flex items-center gap-1 shrink-0">
                    {typeof selectedDayMetric.weightKg === "number" && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-muted rounded-full text-[10px] text-foreground font-medium border border-border/70">
                        <Scale className="w-2.5 h-2.5 text-muted-foreground stroke-[1.8]" />
                        <span>{selectedDayMetric.weightKg}</span>
                        <span className="text-[9px] text-muted-foreground">kg</span>
                      </span>
                    )}
                    {typeof selectedDayMetric.waistCm === "number" && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-muted rounded-full text-[10px] text-foreground font-medium border border-border/70">
                        <Ruler className="w-2.5 h-2.5 text-muted-foreground stroke-[1.8]" />
                        <span>{selectedDayMetric.waistCm}</span>
                        <span className="text-[9px] text-muted-foreground">cm</span>
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 text-xs font-mono shrink-0">
                <div className="flex items-center gap-1">
                  <span className="text-muted-foreground">合計:</span>
                  <span
                    className={`font-semibold ${
                      isSelectedDateOver ? "text-danger" : "text-foreground"
                    }`}
                  >
                    {selectedDayTotalCalories} <span className="text-[10px] font-normal text-muted-foreground">kcal</span>
                  </span>
                </div>
                {selectedDayTotalProtein > 0 && (
                  <div className="flex items-center gap-1 border-l border-border/80 pl-2">
                    <span className="text-muted-foreground">P:</span>
                    <span className="font-semibold text-foreground">
                      {selectedDayTotalProtein} <span className="text-[10px] font-normal text-muted-foreground">g</span>
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* 明細列表內容 (可滾動) */}
            <div className="flex-1 overflow-y-auto no-scrollbar min-h-0">
              {selectedDayEntries.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-4 text-muted-foreground">
                  <span className="text-sm">該日尚無飲食紀錄</span>
                  <span className="text-xs text-muted-foreground/70 mt-1">
                    點擊上方趨勢圖的其他日期可檢視該日餐點
                  </span>
                </div>
              ) : (
                <ul className="divide-y divide-border/40">
                  {selectedDayEntries.map(function renderItem(item) {
                    const itemTime = new Date(item.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: false,
                    });
                    return (
                      <li
                        key={item.id}
                        className="py-2 flex items-center justify-between text-xs"
                      >
                        <div className="flex flex-col gap-0.5">
                          <span className="font-medium text-foreground">{item.name}</span>
                          <span className="text-[11px] text-muted-foreground font-mono tabular-nums">
                            {itemTime}
                          </span>
                        </div>
                        <div className="flex flex-col items-end">
                          <span className="font-semibold text-foreground font-mono tabular-nums">
                            {item.calories} kcal
                          </span>
                          {typeof item.protein === "number" && item.protein > 0 ? (
                            <span className="text-[11px] font-medium text-muted-foreground font-mono tabular-nums">
                              P: {Math.round(item.protein * 10) / 10}g
                            </span>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </>
        )}
      </section>
      </div>
    </PageTransition>
  );
}
