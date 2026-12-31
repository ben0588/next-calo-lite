"use client";

import { useMemo } from "react";
import { MetricTrendPoint } from "@/lib/body-metrics";

interface MetricTrendChartProps {
  points: MetricTrendPoint[];
  targetValue?: number;
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

export function MetricTrendChart(props: MetricTrendChartProps) {
  const { points, targetValue, selectedDate, onSelectDate } = props;

  // SVG 座標規格（與 MicroTrend 熱量柱狀圖保持完全一致的 320 x 120，切換時 100% 零高度抖動）
  const SVG_WIDTH = 320;
  const SVG_HEIGHT = 120;
  const TOP_PADDING = 22;
  const BOTTOM_BASELINE = 108;
  const PLOT_HEIGHT = BOTTOM_BASELINE - TOP_PADDING;

  // 取得有效紀錄的數值以決定 Y 軸縮放範圍
  const recordedPoints = useMemo(
    function getValidPoints() {
      return points.filter(function hasVal(p) {
        return typeof p.value === "number";
      });
    },
    [points]
  );

  const { targetY, coordinates } = useMemo(
    function calculateScales() {
      if (recordedPoints.length === 0) {
        return { targetY: null, coordinates: [] };
      }

      const values = recordedPoints.map(function getV(p) {
        return p.value as number;
      });

      if (typeof targetValue === "number" && targetValue > 0) {
        values.push(targetValue);
      }

      const minVal = Math.min(...values);
      const maxVal = Math.max(...values);
      const span = maxVal - minVal;

      // 預留上下邊距 (若數值完全相等則固定 +-2)
      const padding = span > 0 ? span * 0.25 : 2;
      const computedYMin = Math.floor((minVal - padding) * 10) / 10;
      const computedYMax = Math.ceil((maxVal + padding) * 10) / 10;
      const range = computedYMax - computedYMin || 1;

      // 計算目標水平參考線 Y 座標
      let computedTargetY: number | null = null;
      if (typeof targetValue === "number" && targetValue >= computedYMin && targetValue <= computedYMax) {
        const ratio = (targetValue - computedYMin) / range;
        computedTargetY = BOTTOM_BASELINE - ratio * PLOT_HEIGHT;
      }

      // 計算各點 (X, Y) 像素座標
      const colWidth = SVG_WIDTH / 7;
      const coords = points.map(function mapPoint(p, index) {
        const x = colWidth * index + colWidth / 2;
        let y: number | null = null;
        if (typeof p.value === "number") {
          const ratio = (p.value - computedYMin) / range;
          y = BOTTOM_BASELINE - ratio * PLOT_HEIGHT;
        }
        return {
          ...p,
          x,
          y,
          isSelected: p.date === selectedDate,
        };
      });

      return {
        targetY: computedTargetY,
        coordinates: coords,
      };
    },
    [recordedPoints, targetValue, points, selectedDate, PLOT_HEIGHT, BOTTOM_BASELINE]
  );

  // 產生連線折線 SVG 路徑
  const polylinePoints = useMemo(
    function makePolyline() {
      const validCoords = coordinates.filter(function isValid(c) {
        return c.y !== null;
      });
      return validCoords
        .map(function toStr(c) {
          return `${c.x},${c.y}`;
        })
        .join(" ");
    },
    [coordinates]
  );

  return (
    <div className="w-full relative select-none">
      <svg
        viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
        className="w-full h-auto overflow-visible select-none"
      >
        {/* 目標參考虛線 */}
        {targetY !== null && (
          <line
            x1="12"
            y1={targetY}
            x2={SVG_WIDTH - 12}
            y2={targetY}
            stroke="var(--color-border)"
            strokeDasharray="4 3"
            strokeWidth="1"
          />
        )}

        {/* 無數據時友善提示 */}
        {recordedPoints.length === 0 ? (
          <text
            x={SVG_WIDTH / 2}
            y={SVG_HEIGHT / 2 + 4}
            textAnchor="middle"
            className="text-xs fill-muted-foreground/80 select-none"
            fontSize="11"
          >
            該週期尚無紀錄，請於主畫面速記框填寫
          </text>
        ) : (
          <>
            {/* 連線折線 (近單色曜石黑) */}
            {polylinePoints && (
              <polyline
                fill="none"
                stroke="var(--color-foreground)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polylinePoints}
              />
            )}

            {/* 各點幾何端點與點選區域 */}
            {coordinates.map(function renderDot(point) {
              return (
                <g
                  key={point.date}
                  onClick={function handleClick() {
                    onSelectDate(point.date);
                  }}
                  className="cursor-pointer group"
                >
                  {/* 透明擴大點擊感應區 */}
                  <rect
                    x={point.x - 18}
                    y={0}
                    width={36}
                    height={SVG_HEIGHT}
                    fill="transparent"
                  />

                  {/* 選中時的垂直背景高亮軸線 */}
                  {point.isSelected && (
                    <line
                      x1={point.x}
                      y1={TOP_PADDING - 6}
                      x2={point.x}
                      y2={BOTTOM_BASELINE + 6}
                      stroke="var(--color-border)"
                      strokeDasharray="2 2"
                      strokeWidth="1"
                    />
                  )}

                  {/* 實體數值點 */}
                  {point.y !== null && (
                    <>
                      {/* 數值標籤（選中或今日優先顯示） */}
                      <text
                        x={point.x}
                        y={point.y - 7}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight={point.isSelected || point.isToday ? "600" : "400"}
                        className={
                          point.isSelected
                            ? "fill-foreground font-mono"
                            : "fill-muted-foreground font-mono"
                        }
                      >
                        {point.value}
                      </text>

                      {/* 端點圓圈 */}
                      <circle
                        cx={point.x}
                        cy={point.y}
                        r={point.isSelected ? 5 : 3.5}
                        fill="var(--color-background)"
                        stroke="var(--color-foreground)"
                        strokeWidth={point.isSelected ? "2.5" : "1.8"}
                        className="transition-[r,stroke-width]"
                      />
                    </>
                  )}
                </g>
              );
            })}
          </>
        )}
      </svg>
    </div>
  );
}
