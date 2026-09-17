"use client";

import { useState, useMemo } from "react";
import { CaloEntry } from "@/components/providers/calo-provider";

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
  const [todayStr] = useState(() => formatTimestampToDate(Date.now()));

  // SVG 畫布座標規格（嚴格遵循 DESIGN.md 幾何比例）
  const SVG_WIDTH = 320;
  const SVG_HEIGHT = 140;
  const TOP_PADDING = 24;    // 預留頂部數值排空間
  const BOTTOM_BASELINE = 132; // 柱體底線
  const MAX_BAR_HEIGHT = BOTTOM_BASELINE - TOP_PADDING; // 可繪製最大高度 (108px)
  const BAR_WIDTH = 24;      // 柱體寬度 (符合 Cal.com 幾何節奏)
  const CORNER_RADIUS = 4;   // DESIGN.md 規範之微半徑 rx=4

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
      {/* 頂部極簡標題列：嚴格遵循 DESIGN.md 單一資訊層級，全頁僅在此處標記目標 */}
      <div className="flex items-center justify-between mb-3 px-1">
        <h3 className="text-xs font-semibold text-foreground tracking-tight">
          7 日熱量趨勢
        </h3>
        <span className="text-[11px] font-mono text-muted-foreground">
          目標 {safeTarget} kcal
        </span>
      </div>

      {/* 純原生 SVG 幾何圖表（0 KB 外部依賴，精確對齊 DESIGN.md Token） */}
      <div className="w-full relative">
        <svg
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          className="w-full h-auto overflow-visible select-none"
        >
          {/* 目標參考虛線：1px hairline #e5e7eb 橫向貫穿畫布 */}
          <line
            x1="8"
            y1={targetY}
            x2={SVG_WIDTH - 8}
            y2={targetY}
            stroke="#e5e7eb"
            strokeDasharray="4 3"
            strokeWidth="1"
          />

          {/* 7 根幾何長條柱繪製 */}
          {trendDays.map(function renderBar(day, index) {
            // 每根柱體的 X 軸中心座標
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

                {/* 頂部整齊排列數值（Inter 600，超標紅／正常灰／0 卡灰線） */}
                <text
                  x={centerX}
                  y="14"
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

                {/* 柱體底槽軌道：極淡灰 #f4f4f5，營造專業精密儀表板質感 */}
                <rect
                  x={barX}
                  y={TOP_PADDING}
                  width={BAR_WIDTH}
                  height={MAX_BAR_HEIGHT}
                  rx={CORNER_RADIUS}
                  fill="#f4f4f5"
                  className="transition-colors"
                />

                {/* 實體幾何長條柱：DESIGN.md Semantic Token (#10b981 / #ef4444) */}
                {day.calories > 0 ? (
                  <rect
                    x={barX}
                    y={day.trackY}
                    width={BAR_WIDTH}
                    height={day.height}
                    rx={CORNER_RADIUS}
                    fill={day.isOver ? "#ef4444" : "#10b981"}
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
                    stroke="#d4d4d8"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                )}
              </g>
            );
          })}
        </svg>

        {/* 底部星期與日期按鈕列：採用 DESIGN.md category-tab-active 樣式（無閃爍、0 佈局抖動） */}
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
    </div>
  );
}
