"use client";

import { useMemo } from "react";
import { DayBarData } from "@/lib/trend-aggregator";

interface MonthlyBarChartProps {
  days: DayBarData[];               // 當月每日資料陣列 (28~31 筆)
  targetCalories: number;           // 每日目標熱量 (繪製目標虛線用)
  selectedDate: string;             // 當前選取的日期 (YYYY-MM-DD)
  onSelectDate: (dateStr: string) => void; // 點擊單日柱體之回呼函式
}

// ==========================================
// SVG 幾何尺寸常數 (遵循 DESIGN.md 規範)
// ==========================================
const SVG_WIDTH = 340;              // SVG 畫布總寬度
const SVG_HEIGHT = 150;             // SVG 畫布總高度
const TOP_PADDING = 24;             // 頂部留白 (預留數值 Tooltip 空間)
const BOTTOM_BASELINE = 126;        // 柱體底線 Y 座標 (下方保留 X 軸文字空間)
const MAX_BAR_HEIGHT = BOTTOM_BASELINE - TOP_PADDING; // 柱體最大可用繪製高度 (102px)
const CORNER_RADIUS = 2;            // 柱體頂部微圓角

export function MonthlyBarChart(props: MonthlyBarChartProps) {
  const { days, targetCalories, selectedDate, onSelectDate } = props;

  // 1. 動態計算當月每日柱體幾何座標與選取日資訊
  const { calculatedBars, targetY, selectedBarInfo } = useMemo(() => {
    const totalDays = days.length; // 該月總天數 (28, 29, 30 或 31)

    // 找出當月最大熱量值，確保刻度高度不溢出畫布
    const maxVal = Math.max(
      targetCalories,
      ...days.map((d) => d.calories),
      500
    );

    // 計算目標熱量虛線在畫布中的 Y 軸位置
    const tY = BOTTOM_BASELINE - (targetCalories / maxVal) * MAX_BAR_HEIGHT;

    // 計算自適應等寬柱體間距與寬度
    const horizontalMargin = 12;    // 畫布左右內縮邊距
    const availableWidth = SVG_WIDTH - horizontalMargin * 2;
    const step = availableWidth / totalDays; // 每一天的槽位總寬
    const barWidth = Math.max(5, Math.min(7, step - 3)); // 柱體寬度鎖定在 5~7px 之間

    // 逐日計算柱體 X, Y, 高度與狀態
    const bars = days.map((day, idx) => {
      const x = horizontalMargin + idx * step + (step - barWidth) / 2; // 柱體居中 X 座標
      const slotX = horizontalMargin + idx * step;                     // 點擊感應槽起點 X
      const slotWidth = step;                                         // 感應槽寬度
      const ratio = maxVal > 0 ? day.calories / maxVal : 0;          // 熱量比例
      const height = Math.min(MAX_BAR_HEIGHT, Math.max(day.calories > 0 ? 3 : 0, ratio * MAX_BAR_HEIGHT));
      const y = BOTTOM_BASELINE - height;                             // 柱體頂點 Y 座標
      const isSelected = day.dateStr === selectedDate;                 // 是否為當前選中日
      const dayNum = idx + 1;                                         // 當月第幾日 (1~31)

      return {
        ...day,
        dayNum,
        x,
        y,
        slotX,
        slotWidth,
        width: barWidth,
        height,
        isSelected,
      };
    });

    // 取得當前被選中日的座標與熱量，用於頂部資訊浮現
    const selectedBar = bars.find((b) => b.isSelected);
    const selectedInfo = selectedBar
      ? {
          x: selectedBar.x + selectedBar.width / 2,
          y: selectedBar.y,
          calories: selectedBar.calories,
          dateStr: selectedBar.dateStr,
          dayNum: selectedBar.dayNum,
        }
      : null;

    return { calculatedBars: bars, targetY: tY, selectedBarInfo: selectedInfo };
  }, [days, targetCalories, selectedDate]);

  return (
    <div className="bg-card border border-border rounded-xl p-3.5 flex flex-col gap-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] select-none">
      {/* 頂部圖例說明與選中日數值提示 */}
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-foreground">月度飲食節奏</span>
          <span className="text-[11px] text-muted-foreground font-mono">
            目標 {targetCalories} kcal
          </span>
        </div>

        {selectedBarInfo && (
          <div className="flex items-center gap-1.5 font-mono text-[11px]">
            <span className="text-muted-foreground">{selectedBarInfo.dayNum} 日:</span>
            <span className="font-semibold text-foreground">
              {selectedBarInfo.calories} <span className="font-normal text-muted-foreground">kcal</span>
            </span>
          </div>
        )}
      </div>

      {/* SVG 柱狀圖本體 */}
      <div className="w-full relative flex items-center justify-center">
        <svg
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          className="w-full h-auto overflow-visible touch-manipulation"
        >
          {/* 目標熱量虛線基準線 */}
          <line
            x1="10"
            y1={targetY}
            x2={SVG_WIDTH - 10}
            y2={targetY}
            stroke="currentColor"
            strokeDasharray="3 3"
            className="text-border stroke-[1.2]"
          />

          {/* 遍歷渲染每日長條柱 */}
          {calculatedBars.map((bar) => {
            return (
              <g
                key={bar.dateStr}
                onClick={() => onSelectDate(bar.dateStr)}
                className="cursor-pointer group"
              >
                {/* 1. 週末背景淡灰色槽 (標示週六與週日作息) */}
                {bar.isWeekend && (
                  <rect
                    x={bar.slotX + 0.5}
                    y={TOP_PADDING}
                    width={bar.slotWidth - 1}
                    height={BOTTOM_BASELINE - TOP_PADDING}
                    fill="currentColor"
                    className="text-muted/15"
                    rx={1}
                  />
                )}

                {/* 2. 透明感應熱區 (放大手機點擊範圍至整列) */}
                <rect
                  x={bar.slotX}
                  y={TOP_PADDING}
                  width={bar.slotWidth}
                  height={BOTTOM_BASELINE - TOP_PADDING + 18}
                  fill="transparent"
                />

                {/* 3. 柱體背景淡色軌道 (滿格底線) */}
                <rect
                  x={bar.x}
                  y={TOP_PADDING}
                  width={bar.width}
                  height={MAX_BAR_HEIGHT}
                  rx={CORNER_RADIUS}
                  fill="currentColor"
                  className="text-muted/20"
                />

                {/* 4. 實際攝取熱量柱 (綠色達標 / 紅色超標 / 黑色當前選取) */}
                {bar.height > 0 && (
                  <rect
                    x={bar.x}
                    y={bar.y}
                    width={bar.width}
                    height={bar.height}
                    rx={CORNER_RADIUS}
                    className={`transition-all duration-200 ${
                      bar.isSelected
                        ? "fill-foreground"
                        : bar.isOver
                        ? "fill-danger/90 hover:fill-danger"
                        : "fill-primary/80 hover:fill-primary"
                    }`}
                  />
                )}

                {/* 5. 選中日底座小圓點游標 */}
                {bar.isSelected && (
                  <circle
                    cx={bar.x + bar.width / 2}
                    cy={BOTTOM_BASELINE + 4}
                    r={2}
                    className="fill-foreground"
                  />
                )}

                {/* 6. X 軸日期數字刻度 (每 5 天與最後一日顯示，維持畫面簡潔) */}
                {(bar.dayNum === 1 || bar.dayNum % 5 === 0 || bar.dayNum === calculatedBars.length) && (
                  <text
                    x={bar.x + bar.width / 2}
                    y={BOTTOM_BASELINE + 16}
                    textAnchor="middle"
                    className={`text-[9px] font-mono select-none ${
                      bar.isSelected
                        ? "font-bold fill-foreground"
                        : "fill-muted-foreground/80"
                    }`}
                  >
                    {bar.dayNum}
                  </text>
                )}
              </g>
            );
          })}

          {/* 底部水平基準線 */}
          <line
            x1="8"
            y1={BOTTOM_BASELINE}
            x2={SVG_WIDTH - 8}
            y2={BOTTOM_BASELINE}
            stroke="currentColor"
            className="text-border/70 stroke-[1]"
          />
        </svg>
      </div>

      {/* 底部圖例說明列 */}
      <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground border-t border-border/50">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-primary/80 inline-block" />
            <span>達標</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-danger/90 inline-block" />
            <span>超標</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-muted/30 border border-muted/50 inline-block" />
            <span>週末槽</span>
          </div>
        </div>
        <span className="text-[10px] text-muted-foreground/70">
          點選柱體查看明細
        </span>
      </div>
    </div>
  );
}
