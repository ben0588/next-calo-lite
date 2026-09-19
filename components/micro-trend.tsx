"use client";

import { useState, useMemo } from "react";
import { useCalo, CaloEntry } from "@/components/providers/calo-provider";
import { calculateMetricTrendPoints } from "@/lib/body-metrics";
import { MetricTrendChart } from "@/components/body-metrics/metric-trend-chart";

interface MicroTrendProps {
  entries: CaloEntry[];
  targetCalories: number;
  selectedDate: string; // YYYY-MM-DD
  onSelectDate: (date: string) => void;
  anchorDate?: Date;    // 翻頁週期基準日 (預設為今日)
}

interface DayTrendData {
  date: string;       // YYYY-MM-DD
  dayLabel: string;   // 星期簡寫 (例如：五、六、日...今)
  monthDay: string;   // 月/日 (例如：9/4)
  calories: number;
  isOver: boolean;
  isToday: boolean;
  isSelected: boolean;
  height: number;     // SVG 像素高度
  trackY: number;     // SVG 柱槽起點
}

const WEEKDAY_NAMES = ["日", "一", "二", "三", "四", "五", "六"];

// 將時間戳轉換為 YYYY-MM-DD
function formatTimestampToDate(timestamp: number): string {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const day = date.getDate().toString().padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function MicroTrend(props: MicroTrendProps) {
  const { entries, targetCalories, selectedDate, onSelectDate, anchorDate } = props;
  const { metrics, metricSettings } = useCalo();
  const [activeTab, setActiveTab] = useState<"calories" | "weight" | "waist">("calories");
  const [todayStr] = useState(() => formatTimestampToDate(Date.now()));

  const hasMultipleTabs = metricSettings.trackWeight || metricSettings.trackWaist;

  // SVG 畫布座標規格（嚴格遵循 DESIGN.md 幾何比例，與體態折線圖 100% 等高）
  const SVG_WIDTH = 320;
  const SVG_HEIGHT = 120;
  const TOP_PADDING = 20;    // 預留頂部數值排空間
  const BOTTOM_BASELINE = 114; // 柱體底線
  const MAX_BAR_HEIGHT = BOTTOM_BASELINE - TOP_PADDING; // 可繪製最大高度 (94px)
  const BAR_WIDTH = 24;      // 柱體寬度 (符合 Cal.com 幾何節奏)
  const CORNER_RADIUS = 4;   // DESIGN.md 規範之微半徑 rx=4

  // 計算體重與腰圍 7 日走勢統計資訊
  const weightTrend = useMemo(
    function getWeightTrend() {
      return calculateMetricTrendPoints(metrics, "weightKg", 7);
    },
    [metrics]
  );

  const waistTrend = useMemo(
    function getWaistTrend() {
      return calculateMetricTrendPoints(metrics, "waistCm", 7);
    },
    [metrics]
  );

  // 動態計算近 7 日每日熱量累計與精確 SVG 幾何座標
  const { trendDays, targetY, safeTarget } = useMemo(
    function calculateTrendData() {
      const base = anchorDate ? new Date(anchorDate) : new Date();
      const caloriesByDate = new Map<string, number>();

      for (const entry of entries) {
        const dateKey = formatTimestampToDate(entry.createdAt);
        caloriesByDate.set(dateKey, (caloriesByDate.get(dateKey) || 0) + entry.calories);
      }

      const recentCaloriesList: number[] = [];
      const rawDays: { dateStr: string; d: Date; isToday: boolean }[] = [];

      for (let i = 6; i >= 0; i--) {
        const d = new Date(base);
        d.setDate(base.getDate() - i);

        const year = d.getFullYear();
        const month = (d.getMonth() + 1).toString().padStart(2, "0");
        const day = d.getDate().toString().padStart(2, "0");
        const dateStr = `${year}-${month}-${day}`;

        const cals = caloriesByDate.get(dateStr) || 0;
        recentCaloriesList.push(cals);
        rawDays.push({ dateStr, d, isToday: dateStr === todayStr });
      }

      // 動態上限公式：滿刻度對齊最高日或目標加成
      const maxDailyCal = Math.max(...recentCaloriesList, 0);
      const safeTargetVal = targetCalories > 0 ? targetCalories : 2000;
      const maxScale = Math.max(safeTargetVal * 1.25, maxDailyCal * 1.08, 1200);

      // 計算目標水平線的精確 Y 座標
      const targetRatio = Math.min(Math.max(safeTargetVal / maxScale, 0.1), 0.9);
      const computedTargetY = BOTTOM_BASELINE - (targetRatio * MAX_BAR_HEIGHT);

      const days: DayTrendData[] = [];

      for (let i = 0; i < rawDays.length; i++) {
        const item = rawDays[i];
        const dateStr = item.dateStr;
        const d = item.d;
        const isToday = item.isToday;

        const dayLabel = isToday ? "今" : WEEKDAY_NAMES[d.getDay()];
        const monthDay = `${d.getMonth() + 1}/${d.getDate()}`;
        const calories = caloriesByDate.get(dateStr) || 0;
        const isOver = calories > safeTargetVal;
        const isSelected = dateStr === selectedDate;

        // 計算此柱體在 SVG 畫布中的實體像素高度
        const ratio = Math.min(Math.max(calories / maxScale, 0), 1);
        const barH = Math.round(ratio * MAX_BAR_HEIGHT);
        const trackY = BOTTOM_BASELINE - barH;

        days.push({
          date: dateStr,
          dayLabel,
          monthDay,
          calories,
          isOver,
          isToday,
          isSelected,
          height: barH,
          trackY,
        });
      }

      return {
        trendDays: days,
        targetY: computedTargetY,
        safeTarget: safeTargetVal,
      };
    },
    [entries, targetCalories, selectedDate, anchorDate, todayStr, MAX_BAR_HEIGHT, BOTTOM_BASELINE]
  );

  return (
    <div className="flex flex-col w-full bg-card border border-border rounded-xl p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      {/* 1. 頂部標題與 Nav-pill-group 膠囊切換列 */}
      <div className="flex items-center justify-between mb-3 px-1">
        {hasMultipleTabs ? (
          <div className="inline-flex p-0.5 bg-muted rounded-full border border-border/60">
            <button
              type="button"
              onClick={function selectCaloriesTab() {
                setActiveTab("calories");
              }}
              className={`px-2.5 py-1 text-xs rounded-full transition-all active:scale-95 ${
                activeTab === "calories"
                  ? "bg-card text-foreground font-semibold shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              熱量赤字
            </button>

            {metricSettings.trackWeight && (
              <button
                type="button"
                onClick={function selectWeightTab() {
                  setActiveTab("weight");
                }}
                className={`px-2.5 py-1 text-xs rounded-full transition-all active:scale-95 ${
                  activeTab === "weight"
                    ? "bg-card text-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                體重走勢
              </button>
            )}

            {metricSettings.trackWaist && (
              <button
                type="button"
                onClick={function selectWaistTab() {
                  setActiveTab("waist");
                }}
                className={`px-2.5 py-1 text-xs rounded-full transition-all active:scale-95 ${
                  activeTab === "waist"
                    ? "bg-card text-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                腰圍變化
              </button>
            )}
          </div>
        ) : (
          <h3 className="text-xs font-semibold text-foreground tracking-tight">
            7 日熱量趨勢
          </h3>
        )}

        {/* 若僅有單一熱量 Tab，右側直接顯示目標 */}
        {!hasMultipleTabs && (
          <span className="text-[11px] font-mono text-muted-foreground">
            目標 {safeTarget} kcal
          </span>
        )}
      </div>

      {/* 2. 多 Tab 時統一指標摘要列 (高度完全固定為 h-5，嚴防切換時垂直跳動) */}
      {hasMultipleTabs && (
        <div className="flex items-center justify-between mb-2 px-1 text-[11px] h-5">
          {activeTab === "calories" && (
            <>
              <span className="text-xs font-semibold text-foreground tracking-tight">
                7 日熱量赤字
              </span>
              <span className="font-mono text-muted-foreground">
                目標 {safeTarget} kcal
              </span>
            </>
          )}

          {activeTab === "weight" && (
            <>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-foreground tracking-tight">
                  7 日體重趨勢
                </span>
                {weightTrend.stats.weeklyChange !== undefined && (
                  <span
                    className={`font-mono font-medium px-1.5 py-0.5 rounded-sm ${
                      weightTrend.stats.weeklyChange < 0
                        ? "bg-muted text-success font-semibold"
                        : weightTrend.stats.weeklyChange > 0
                        ? "bg-muted text-foreground"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {weightTrend.stats.weeklyChange < 0
                      ? `↓ ${Math.abs(weightTrend.stats.weeklyChange)} kg`
                      : weightTrend.stats.weeklyChange > 0
                      ? `↑ ${weightTrend.stats.weeklyChange} kg`
                      : "持平"}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 font-mono text-muted-foreground">
                {weightTrend.stats.latestValue !== undefined && (
                  <span>最新 {weightTrend.stats.latestValue} kg</span>
                )}
                {metricSettings.targetWeightKg && weightTrend.stats.latestValue !== undefined ? (
                  <span>
                    {" · "}
                    {weightTrend.stats.latestValue === metricSettings.targetWeightKg
                      ? "已達目標"
                      : `距目標 ${Math.abs(
                          Math.round(
                            (weightTrend.stats.latestValue - metricSettings.targetWeightKg) * 10
                          ) / 10
                        )} kg`}
                  </span>
                ) : metricSettings.targetWeightKg ? (
                  <span> · 目標 {metricSettings.targetWeightKg} kg</span>
                ) : null}
              </div>
            </>
          )}

          {activeTab === "waist" && (
            <>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-foreground tracking-tight">
                  7 日腰圍變化
                </span>
                {waistTrend.stats.weeklyChange !== undefined && (
                  <span
                    className={`font-mono font-medium px-1.5 py-0.5 rounded-sm ${
                      waistTrend.stats.weeklyChange < 0
                        ? "bg-muted text-success font-semibold"
                        : waistTrend.stats.weeklyChange > 0
                        ? "bg-muted text-foreground"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {waistTrend.stats.weeklyChange < 0
                      ? `↓ ${Math.abs(waistTrend.stats.weeklyChange)} cm`
                      : waistTrend.stats.weeklyChange > 0
                      ? `↑ ${waistTrend.stats.weeklyChange} cm`
                      : "持平"}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 font-mono text-muted-foreground">
                {waistTrend.stats.latestValue !== undefined && (
                  <span>最新 {waistTrend.stats.latestValue} cm</span>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* 3. 中間圖表區 (全 Tab 純 SVG，viewBox 完全保持 320x120，比例高度 100% 一致) */}
      <div className="w-full relative">
        {activeTab === "calories" ? (
          <svg
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            className="w-full h-auto overflow-visible select-none"
          >
            {/* 目標參考虛線：1px hairline 橫向貫穿畫布 */}
            <line
              x1="8"
              y1={targetY}
              x2={SVG_WIDTH - 8}
              y2={targetY}
              stroke="var(--color-border)"
              strokeDasharray="4 3"
              strokeWidth="1"
            />

            {/* 7 根幾何長條柱繪製 */}
            {trendDays.map(function renderBar(day, index) {
              const colWidth = SVG_WIDTH / 7;
              const centerX = colWidth * index + colWidth / 2;
              const barX = centerX - BAR_WIDTH / 2;

              return (
                <g
                  key={`svg-bar-${day.date}`}
                  onClick={function handleClick() {
                    onSelectDate(day.date);
                  }}
                  className="cursor-pointer group"
                >
                  {/* 透明整列觸控響應熱區 */}
                  <rect
                    x={colWidth * index + 2}
                    y="0"
                    width={colWidth - 4}
                    height={BOTTOM_BASELINE + 4}
                    fill="transparent"
                    className="transition-colors group-hover:fill-muted/20"
                  />

                  {/* 頂部整齊排列數值 */}
                  <text
                    x={centerX}
                    y="13"
                    textAnchor="middle"
                    className={`text-[10px] font-mono font-medium transition-colors ${
                      day.isOver
                        ? "fill-danger font-bold"
                        : day.calories > 0
                        ? "fill-foreground"
                        : "fill-muted-foreground/35"
                    }`}
                  >
                    {day.calories > 0 ? day.calories : "-"}
                  </text>

                  {/* 柱體底槽軌道 */}
                  <rect
                    x={barX}
                    y={TOP_PADDING}
                    width={BAR_WIDTH}
                    height={MAX_BAR_HEIGHT}
                    rx={CORNER_RADIUS}
                    fill="var(--color-muted)"
                    className="transition-colors"
                  />

                  {/* 實體幾何長條柱 */}
                  {day.calories > 0 ? (
                    <rect
                      x={barX}
                      y={day.trackY}
                      width={BAR_WIDTH}
                      height={day.height}
                      rx={CORNER_RADIUS}
                      fill={day.isOver ? "var(--color-danger)" : "var(--color-success)"}
                      className={`transition-opacity duration-150 ${
                        day.isSelected
                          ? "opacity-100"
                          : "opacity-65 group-hover:opacity-90"
                      }`}
                    />
                  ) : (
                    /* 0 卡顯示極簡 1.5px Hairline 水平標線 */
                    <line
                      x1={barX + 4}
                      y1={BOTTOM_BASELINE - 2}
                      x2={barX + BAR_WIDTH - 4}
                      y2={BOTTOM_BASELINE - 2}
                      stroke="var(--color-border)"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  )}
                </g>
              );
            })}
          </svg>
        ) : activeTab === "weight" ? (
          <MetricTrendChart
            points={weightTrend.points}
            targetValue={metricSettings.targetWeightKg}
            selectedDate={selectedDate}
            onSelectDate={onSelectDate}
          />
        ) : (
          <MetricTrendChart
            points={waistTrend.points}
            selectedDate={selectedDate}
            onSelectDate={onSelectDate}
          />
        )}
      </div>

      {/* 4. 底部星期與日期按鈕列 (三個 Tab 全局共用，零高度抖動且統一互動體驗) */}
      <div className="grid grid-cols-7 gap-1 w-full mt-2 pt-2 border-t border-border/40">
        {trendDays.map(function renderDateItem(day) {
          return (
            <button
              key={`btn-date-${day.date}`}
              type="button"
              onClick={function handleClick() {
                onSelectDate(day.date);
              }}
              className="flex flex-col items-center justify-center cursor-pointer focus:outline-none focus:ring-0 focus-visible:outline-none select-none"
            >
              <div
                className={`w-full max-w-[36px] flex flex-col items-center py-1 px-0.5 rounded-md border transition-colors duration-150 ${
                  day.isSelected
                    ? "bg-card text-foreground font-semibold border-border shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                    : day.isToday
                    ? "border-transparent text-primary font-bold bg-primary/10"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/40"
                }`}
              >
                <span className="text-[11px] leading-tight">{day.dayLabel}</span>
                <span className="text-[9px] font-mono leading-tight text-muted-foreground/80">
                  {day.monthDay}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
