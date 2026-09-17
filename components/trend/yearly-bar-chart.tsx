"use client";

import { useMemo } from "react";
import { MonthBarData } from "@/lib/trend-aggregator";

interface YearlyBarChartProps {
  months: MonthBarData[];          // 該年度 12 個月份的聚合數據 (1~12月)
  targetCalories: number;          // 每日目標熱量 (繪製整年對比虛線用)
  onSelectMonth: (monthIndex: number) => void; // 點擊月份下鑽至該月的回呼函式
}

// ==========================================
// SVG 幾何尺寸常數 (遵循 DESIGN.md 規範)
// ==========================================
const SVG_WIDTH = 340;             // SVG 畫布總寬度
const SVG_HEIGHT = 150;            // SVG 畫布總高度
const TOP_PADDING = 24;            // 頂部留白 (預留月均數值標籤空間)
const BOTTOM_BASELINE = 126;       // 柱體底線 Y 座標 (下方保留 X 軸文字空間)
const MAX_BAR_HEIGHT = BOTTOM_BASELINE - TOP_PADDING; // 柱體最大可用高度 (102px)
const BAR_WIDTH = 16;              // 月份柱體固定寬度 (16px，排布 12 根最舒適)
const CORNER_RADIUS = 3;           // 柱體微圓角

export function YearlyBarChart(props: YearlyBarChartProps) {
  const { months, targetCalories, onSelectMonth } = props;

  // 1. 動態計算 12 個月份的月均柱體高度與 X/Y 座標
  const { calculatedBars, targetY } = useMemo(() => {
    // 找出全年最高月均熱量值作為比例分母
    const maxVal = Math.max(
      targetCalories,
      ...months.map((m) => m.avgCalories),
      500
    );

    // 計算目標熱量虛線在畫布中的 Y 座標
    const tY = BOTTOM_BASELINE - (targetCalories / maxVal) * MAX_BAR_HEIGHT;

    // 水平佈局排版：畫布留邊與 12 等分
    const horizontalMargin = 14;
    const availableWidth = SVG_WIDTH - horizontalMargin * 2;
    const step = availableWidth / 12; // 每個月份的可用槽位寬度

    // 逐月計算柱體座標
    const bars = months.map((month, idx) => {
      const x = horizontalMargin + idx * step + (step - BAR_WIDTH) / 2; // 居中 X
      const slotX = horizontalMargin + idx * step;                     // 感應槽 X
      const ratio = maxVal > 0 ? month.avgCalories / maxVal : 0;      // 比例
      const height = Math.min(
        MAX_BAR_HEIGHT,
        Math.max(month.avgCalories > 0 ? 4 : 0, ratio * MAX_BAR_HEIGHT)
      );
      const y = BOTTOM_BASELINE - height;                             // 柱體頂點 Y

      return {
        ...month,
        x,
        y,
        slotX,
        slotWidth: step,
        height,
      };
    });

    return { calculatedBars: bars, targetY: tY };
  }, [months, targetCalories]);

  return (
    <div className="bg-card border border-border rounded-xl p-3.5 flex flex-col gap-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] select-none">
      {/* 頂部標題與圖例說明 */}
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-foreground">年度月均攝取</span>
          <span className="text-[11px] text-muted-foreground font-mono">
            目標 {targetCalories} kcal
          </span>
        </div>
        <span className="text-[11px] text-muted-foreground font-mono">
          共 12 個月
        </span>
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

          {/* 遍歷渲染 12 個月份的月均柱體 */}
          {calculatedBars.map((bar) => {
            return (
              <g
                key={bar.monthIndex}
                onClick={() => onSelectMonth(bar.monthIndex)}
                className="cursor-pointer group"
              >
                {/* 1. 透明點擊感應熱區 (擴大整列觸控範圍) */}
                <rect
                  x={bar.slotX}
                  y={TOP_PADDING}
                  width={bar.slotWidth}
                  height={BOTTOM_BASELINE - TOP_PADDING + 18}
                  fill="transparent"
                />

                {/* 2. 背景槽底色軌道 */}
                <rect
                  x={bar.x}
                  y={TOP_PADDING}
                  width={BAR_WIDTH}
                  height={MAX_BAR_HEIGHT}
                  rx={CORNER_RADIUS}
                  fill="currentColor"
                  className={`transition-colors ${
                    bar.isCurrentMonth
                      ? "text-muted/40"
                      : "text-muted/20 group-hover:text-muted/30"
                  }`}
                />

                {/* 3. 實際月均熱量柱 (月均超標紅 / 月均達標綠 / 當前月份黑底高亮) */}
                {bar.height > 0 && (
                  <rect
                    x={bar.x}
                    y={bar.y}
                    width={BAR_WIDTH}
                    height={bar.height}
                    rx={CORNER_RADIUS}
                    className={`transition-all duration-200 ${
                      bar.isCurrentMonth
                        ? "fill-foreground"
                        : bar.isOver
                        ? "fill-danger/90 group-hover:fill-danger"
                        : "fill-primary/80 group-hover:fill-primary"
                    }`}
                  />
                )}

                {/* 4. 柱頂數值標記 (若該月有紀錄則標記月均值) */}
                {bar.avgCalories > 0 && (
                  <text
                    x={bar.x + BAR_WIDTH / 2}
                    y={bar.y - 4}
                    textAnchor="middle"
                    className="text-[8px] font-mono fill-muted-foreground select-none"
                  >
                    {bar.avgCalories}
                  </text>
                )}

                {/* 5. X 軸月份標籤 (1月 ~ 12月) */}
                <text
                  x={bar.x + BAR_WIDTH / 2}
                  y={BOTTOM_BASELINE + 16}
                  textAnchor="middle"
                  className={`text-[9px] font-mono select-none ${
                    bar.isCurrentMonth
                      ? "font-bold fill-foreground"
                      : "fill-muted-foreground group-hover:fill-foreground"
                  }`}
                >
                  {bar.monthLabel}
                </text>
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

      {/* 底部圖例與下鑽操作提示 */}
      <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground border-t border-border/50">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-primary/80 inline-block" />
            <span>月均達標</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-danger/90 inline-block" />
            <span>月均超標</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-foreground inline-block" />
            <span>當前月份</span>
          </div>
        </div>
        <span className="text-[10px] text-muted-foreground/70">
          點擊月份直接下鑽
        </span>
      </div>
    </div>
  );
}
