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
  isRefeed: boolean;  // 是否為代謝重置日 (Refeed Day)
  targetForDay: number; // 該日有效目標熱量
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
  const { metrics, metricSettings, getTargetForDate } = useCalo();
  const [activeTab, setActiveTab] = useState<"calories" | "weight" | "waist">("calories");
  const [todayStr] = useState(() => formatTimestampToDate(Date.now()));

  const hasMultipleTabs = metricSettings.trackWeight || metricSettings.trackWaist;

  // SVG 畫布座標規格（嚴格遵循 DESIGN.md 幾何比例，與體態折線圖 100% 等高）
  const SVG_WIDTH = 320;
  const SVG_HEIGHT = 120;
  const TOP_PADDING = 20;    // 預留頂部數值排空間
  const BOTTOM_BASELINE = 114; // 柱體底線
  const MAX_BAR_HEIGHT = BOTTOM_BASELINE - TOP_PADDING; // 可繪製最大高度 (94px)
  const BAR_WIDTH = 24;      // 柱體寬度 (符合 Apple 幾何節奏)
  const CORNER_RADIUS = 4;   // DESIGN.md 規範之微半徑 rx=4

  // 計算體重與腰圍 7 日走勢統計資訊（支援 anchorDate 基準日翻頁連動）
  const weightTrend = useMemo(
    function getWeightTrend() {
      return calculateMetricTrendPoints(metrics, "weightKg", 7, anchorDate);
    },
    [metrics, anchorDate]
  );

  const waistTrend = useMemo(
    function getWaistTrend() {
      return calculateMetricTrendPoints(metrics, "waistCm", 7, anchorDate);
    },
    [metrics, anchorDate]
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
        const refeedInfo = getTargetForDate(dateStr);
        const dayTarget = refeedInfo.target;
        const isOver = calories > dayTarget;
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
          isRefeed: refeedInfo.isRefeed,
          targetForDay: dayTarget,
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
    [entries, targetCalories, selectedDate, anchorDate, todayStr, MAX_BAR_HEIGHT, BOTTOM_BASELINE, getTargetForDate]
  );

  const selectedDay = useMemo(() => {
    return trendDays.find((d) => d.isSelected);
  }, [trendDays]);

  return (
    <div className="bg-card border border-border rounded-xl p-3.5 flex flex-col justify-between h-67 shadow-[0_1px_2px_rgba(0,0,0,0.03)] select-none">
      {/* 1. 頂部標題與 Nav-pill-group 膠囊切換列 (加入 mb-2 徹底消除與下方摘要列沾黏) */}
      <div className="flex items-center justify-between h-7 mb-2">
        {hasMultipleTabs ? (
          <div className="inline-flex p-0.5 bg-muted rounded-full border border-border/60">
            <button
              type="button"
              onClick={function selectCaloriesTab() {
                setActiveTab("calories");
              }}
              className={`min-w-17 px-2.5 py-1 text-xs text-center rounded-full transition-[transform,background-color,color] duration-150 active:scale-95 cursor-pointer select-none ${
                activeTab === "calories"
                  ? "bg-surface text-foreground font-semibold shadow-xs"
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
                className={`min-w-17 px-2.5 py-1 text-xs text-center rounded-full transition-[transform,background-color,color] duration-150 active:scale-95 cursor-pointer select-none ${
                  activeTab === "weight"
                    ? "bg-surface text-foreground font-semibold shadow-xs"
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
                className={`min-w-17 px-2.5 py-1 text-xs text-center rounded-full transition-[transform,background-color,color] duration-150 active:scale-95 cursor-pointer select-none ${
                  activeTab === "waist"
                    ? "bg-surface text-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                腰圍變化
              </button>
            )}
          </div>
        ) : (
          <span className="text-xs font-semibold text-foreground">7 日飲食節奏</span>
        )}

        {/* 右側目標提示 */}
        {activeTab === "calories" && (
          <span className="text-[11px] font-mono text-muted-foreground">
            目標 {safeTarget} kcal
          </span>
        )}
      </div>

      {/* 2. 統一指標摘要列 (固定高度 h-5，嚴防切換時垂直跳動) */}
      <div className="flex items-center justify-between text-[11px] h-5 px-0.5">
        {activeTab === "calories" && (
          <>
            <span className="font-semibold text-foreground tracking-tight">
              7 日每日攝取
            </span>
            {selectedDay ? (
              <div className="flex items-center gap-1 font-mono tabular-nums">
                {selectedDay.isRefeed && (
                  <span className="text-[10px] font-sans font-semibold text-warning bg-warning-fill/12 px-1 rounded border border-warning-fill/25 mr-0.5">
                    ⭐ 重置日
                  </span>
                )}
                <span className="text-muted-foreground">{selectedDay.dayLabel} ({selectedDay.monthDay}):</span>
                <span className="font-semibold text-foreground">
                  {selectedDay.calories > 0 ? selectedDay.calories : 0}{" "}
                  <span className="font-normal text-muted-foreground">kcal</span>
                </span>
              </div>
            ) : (
              <span className="text-muted-foreground">點選下方柱體看單日</span>
            )}
          </>
        )}

        {activeTab === "weight" && (
          <>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground tracking-tight">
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
              <span className="font-semibold text-foreground tracking-tight">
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

      {/* 3. 中間圖表區 (全 Tab 純 SVG，viewBox 完全保持 320x120，比例高度 100% 一致) */}
      <div className="w-full flex-1 flex items-center justify-center relative min-h-0">
        {activeTab === "calories" ? (
          <svg
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            className="w-full h-full max-h-32 overflow-visible select-none"
            preserveAspectRatio="xMidYMid meet"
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

                  {/* 若為代謝重置日，頂部點綴金星 ★ */}
                  {day.isRefeed && (
                    <text
                      x={centerX}
                      y="4"
                      textAnchor="middle"
                      className="text-[9px] fill-warning-fill select-none font-bold"
                    >
                      ★
                    </text>
                  )}

                  {/* 頂部整齊排列數值 */}
                  <text
                    x={centerX}
                    y="14"
                    textAnchor="middle"
                    className={`text-[10px] font-mono tabular-nums font-medium transition-colors ${
                      day.isOver
                        ? "fill-danger font-bold"
                        : day.isRefeed
                        ? "fill-warning font-semibold"
                        : day.calories > 0
                        ? "fill-foreground"
                        : "fill-muted-foreground/45"
                    }`}
                  >
                    {day.calories > 0 ? day.calories : "-"}
                  </text>

                  {/* 柱體底槽軌道 */}
                  <rect
                    x={barX}
                    y={day.trackY}
                    width={BAR_WIDTH}
                    height={BOTTOM_BASELINE - day.trackY}
                    rx={CORNER_RADIUS}
                    ry={CORNER_RADIUS}
                    className="fill-muted/40 transition-colors group-hover:fill-muted/70"
                  />

                  {/* 實際攝取柱體填充 */}
                  {day.height > 0 && (
                    <rect
                      x={barX}
                      y={BOTTOM_BASELINE - day.height}
                      width={BAR_WIDTH}
                      height={day.height}
                      rx={CORNER_RADIUS}
                      ry={CORNER_RADIUS}
                      className={`transition-[fill,opacity] duration-200 ${
                        day.isSelected
                          ? "fill-foreground shadow-xs"
                          : day.isOver
                          ? "fill-danger-fill/90 hover:fill-danger-fill"
                          : day.isRefeed
                          ? "fill-warning-fill/85 hover:fill-warning-fill"
                          : "fill-primary/80 hover:fill-primary"
                      }`}
                    />
                  )}

                  {/* 0 kcal 空白橫線標記 */}
                  {day.calories === 0 && (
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
          <div className="w-full h-full max-h-32 flex items-center justify-center">
            <MetricTrendChart
              points={weightTrend.points}
              targetValue={metricSettings.targetWeightKg}
              selectedDate={selectedDate}
              onSelectDate={onSelectDate}
            />
          </div>
        ) : (
          <div className="w-full h-full max-h-32 flex items-center justify-center">
            <MetricTrendChart
              points={waistTrend.points}
              selectedDate={selectedDate}
              onSelectDate={onSelectDate}
            />
          </div>
        )}
      </div>

      {/* 4. 底部星期與日期按鈕列 (三個 Tab 全局共用，零高度抖動且統一互動體驗) */}
      <div className="grid grid-cols-7 gap-1 w-full pt-1.5 border-t border-border/40 h-11.5 items-center">
        {trendDays.map(function renderDateItem(day) {
          return (
            <button
              key={`btn-date-${day.date}`}
              type="button"
              onClick={function handleClick() {
                onSelectDate(day.date);
              }}
              aria-pressed={day.isSelected}
              className="flex flex-col items-center justify-center cursor-pointer rounded-md select-none"
            >
              <div
                className={`w-full max-w-9 flex flex-col items-center py-0.5 px-0.5 rounded-md border transition-colors duration-150 ${
                  day.isSelected
                    ? "bg-surface text-foreground font-semibold border-border shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                    : day.isToday
                    ? "border-transparent text-primary font-bold bg-primary/10"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/50"
                }`}
              >
                <span className="text-[11px] leading-tight flex items-center justify-center gap-0.5">
                  <span>{day.dayLabel}</span>
                  {day.isRefeed && <span className="text-[8px] text-warning-fill font-bold leading-none">★</span>}
                </span>
                <span className="text-[10px] font-mono tabular-nums leading-tight text-muted-foreground">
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
