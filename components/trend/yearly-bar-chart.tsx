"use client";

import { useState, useMemo } from "react";
import {
  MonthBarData,
  aggregateYearlyMetricTrend,
} from "@/lib/trend-aggregator";
import { BodyMetricEntry, BodyMetricsSettings } from "@/lib/body-metrics";

interface YearlyBarChartProps {
  months: MonthBarData[];          // 該年度 12 個月份的聚合數據 (1~12月)
  targetCalories: number;          // 每日目標熱量 (繪製整年對比虛線用)
  onSelectMonth: (monthIndex: number) => void; // 點擊月份下鑽至該月的回呼函式
  metrics?: BodyMetricEntry[];     // 身體指標歷史紀錄
  metricSettings?: BodyMetricsSettings; // 身體指標開關與目標設定
  year?: number;                   // 當前檢視之年份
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

/**
 * 年度趨勢圖表卡片 (YearlyBarChart)
 * 支援「熱量赤字」12 個月長條圖與「體重走勢 / 腰圍變化」年度月均走勢切換
 * 頂部提供「年度總減重成果（年初 vs 最新）」回顧
 */
export function YearlyBarChart(props: YearlyBarChartProps) {
  const {
    months,
    targetCalories,
    onSelectMonth,
    metrics = [],
    metricSettings = { trackWeight: false, trackWaist: false },
    year = new Date().getFullYear(),
  } = props;

  const [activeTab, setActiveTab] = useState<"calories" | "weight" | "waist">("calories");
  const hasMultipleTabs = metricSettings.trackWeight || metricSettings.trackWaist;

  // 1. 動態計算 12 個月份的熱量月均柱體座標
  const { calculatedBars, targetY } = useMemo(() => {
    const maxVal = Math.max(targetCalories, ...months.map((m) => m.avgCalories), 500);
    const tY = BOTTOM_BASELINE - (targetCalories / maxVal) * MAX_BAR_HEIGHT;

    const horizontalMargin = 14;
    const availableWidth = SVG_WIDTH - horizontalMargin * 2;
    const step = availableWidth / 12;

    const bars = months.map((month, idx) => {
      const x = horizontalMargin + idx * step + (step - BAR_WIDTH) / 2;
      const slotX = horizontalMargin + idx * step;
      const ratio = maxVal > 0 ? month.avgCalories / maxVal : 0;
      const height = Math.min(MAX_BAR_HEIGHT, Math.max(month.avgCalories > 0 ? 4 : 0, ratio * MAX_BAR_HEIGHT));
      const y = BOTTOM_BASELINE - height;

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

  // 2. 聚合年度體重與腰圍走勢數據
  const weightYearData = useMemo(() => {
    return aggregateYearlyMetricTrend(metrics, "weightKg", year);
  }, [metrics, year]);

  const waistYearData = useMemo(() => {
    return aggregateYearlyMetricTrend(metrics, "waistCm", year);
  }, [metrics, year]);

  // 3. 計算當前體態指標 (體重或腰圍) 的年度折線幾何座標
  const currentMetricYear = activeTab === "weight" ? weightYearData : waistYearData;
  const currentTargetValue = activeTab === "weight" ? metricSettings.targetWeightKg : undefined;
  const unit = activeTab === "weight" ? "kg" : "cm";

  const { metricCoords, metricPolyline, metricTargetY } = useMemo(() => {
    const mPoints = currentMetricYear.months;
    const recordedMonths = mPoints.filter((m) => typeof m.avgValue === "number");

    if (recordedMonths.length === 0) {
      return { metricCoords: [], metricPolyline: "", metricTargetY: null };
    }

    const values = recordedMonths.map((m) => m.avgValue as number);
    if (typeof currentTargetValue === "number" && currentTargetValue > 0) {
      values.push(currentTargetValue);
    }

    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const span = maxVal - minVal;
    const padding = span > 0 ? span * 0.25 : 2;
    const computedYMin = Math.floor((minVal - padding) * 10) / 10;
    const computedYMax = Math.ceil((maxVal + padding) * 10) / 10;
    const range = computedYMax - computedYMin || 1;

    let targetLineY: number | null = null;
    if (typeof currentTargetValue === "number" && currentTargetValue >= computedYMin && currentTargetValue <= computedYMax) {
      const ratio = (currentTargetValue - computedYMin) / range;
      targetLineY = BOTTOM_BASELINE - ratio * MAX_BAR_HEIGHT;
    }

    const horizontalMargin = 14;
    const availableWidth = SVG_WIDTH - horizontalMargin * 2;
    const step = availableWidth / 12;

    const coords = mPoints.map((m, idx) => {
      const x = horizontalMargin + idx * step + step / 2;
      let y: number | null = null;
      let barH = 0;
      if (typeof m.avgValue === "number") {
        const ratio = (m.avgValue - computedYMin) / range;
        y = BOTTOM_BASELINE - ratio * MAX_BAR_HEIGHT;
        barH = Math.max(4, ratio * MAX_BAR_HEIGHT);
      }
      return {
        ...m,
        x,
        y,
        barY: BOTTOM_BASELINE - barH,
        barHeight: barH,
        slotX: horizontalMargin + idx * step,
        slotWidth: step,
      };
    });

    const validCoords = coords.filter((c) => c.y !== null);
    const polyline = validCoords.map((c) => `${c.x},${c.y}`).join(" ");

    return {
      metricCoords: coords,
      metricPolyline: polyline,
      metricTargetY: targetLineY,
    };
  }, [currentMetricYear, currentTargetValue]);

  return (
    <div className="bg-card border border-border rounded-xl p-3.5 flex flex-col justify-between h-67 shadow-[0_1px_2px_rgba(0,0,0,0.03)] select-none">
      {/* 1. 頂部 Segmented Tabs 膠囊切換列 (加入 mb-2 徹底消除與下方摘要列沾黏) */}
      <div className="flex items-center justify-between h-7 mb-2">
        {hasMultipleTabs ? (
          <div className="inline-flex p-0.5 bg-muted rounded-full border border-border/60">
            <button
              type="button"
              onClick={() => setActiveTab("calories")}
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
                onClick={() => setActiveTab("weight")}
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
                onClick={() => setActiveTab("waist")}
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
          <span className="text-xs font-semibold text-foreground">年度飲食節奏</span>
        )}

        {/* 右側：熱量 Tab 呈現年均攝取（宏觀資訊優先，避免與摘要列重複目標數值） */}
        {activeTab === "calories" && (() => {
          const activMonths = months.filter((m) => m.avgCalories > 0);
          const yearAvg = activMonths.length > 0
            ? Math.round(activMonths.reduce((s, m) => s + m.avgCalories, 0) / activMonths.length)
            : null;
          return yearAvg !== null ? (
            <span className="text-[11px] text-muted-foreground font-mono tabular-nums">
              年均 {yearAvg} kcal
            </span>
          ) : null;
        })()}
      </div>

      {/* 2. 統一指標摘要列 (固定高度 h-5，嚴格防範切換時垂直抖動) */}
      <div className="flex items-center justify-between text-[11px] h-5 px-0.5">
        {activeTab === "calories" && (
          <>
            <span className="font-semibold text-foreground">
              {year} 年月均
            </span>
            {/* 右側唯一目標對照 — 已移除頂部切換列之重複呈現，此為唯一目標參考 */}
            <span className="font-mono text-muted-foreground tabular-nums">
              日目標 {targetCalories} kcal
            </span>
          </>
        )}

        {activeTab === "weight" && (
          <>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground">年度體重走勢</span>
              {weightYearData.stats.yearChange !== undefined && (
                <span
                  className={`font-mono font-medium px-1.5 py-0.5 rounded-sm ${
                    weightYearData.stats.yearChange < 0
                      ? "bg-muted text-success font-semibold"
                      : weightYearData.stats.yearChange > 0
                      ? "bg-muted text-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {weightYearData.stats.yearChange < 0
                    ? `年度減重 ↓ ${Math.abs(weightYearData.stats.yearChange)} kg`
                    : weightYearData.stats.yearChange > 0
                    ? `年度增重 ↑ ${weightYearData.stats.yearChange} kg`
                    : "持平"}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 font-mono text-muted-foreground">
              {weightYearData.stats.startValue !== undefined && weightYearData.stats.latestValue !== undefined ? (
                <span>
                  年初 {weightYearData.stats.startValue} → 最新 <strong className="text-foreground font-semibold">{weightYearData.stats.latestValue}</strong> kg
                </span>
              ) : (
                <span>{year} 年度尚無紀錄</span>
              )}
            </div>
          </>
        )}

        {activeTab === "waist" && (
          <>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground">年度腰圍變化</span>
              {waistYearData.stats.yearChange !== undefined && (
                <span
                  className={`font-mono font-medium px-1.5 py-0.5 rounded-sm ${
                    waistYearData.stats.yearChange < 0
                      ? "bg-muted text-success font-semibold"
                      : waistYearData.stats.yearChange > 0
                      ? "bg-muted text-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {waistYearData.stats.yearChange < 0
                    ? `年度縮腰 ↓ ${Math.abs(waistYearData.stats.yearChange)} cm`
                    : waistYearData.stats.yearChange > 0
                    ? `年度增加 ↑ ${waistYearData.stats.yearChange} cm`
                    : "持平"}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 font-mono text-muted-foreground">
              {waistYearData.stats.startValue !== undefined && waistYearData.stats.latestValue !== undefined ? (
                <span>
                  年初 {waistYearData.stats.startValue} → 最新 <strong className="text-foreground font-semibold">{waistYearData.stats.latestValue}</strong> cm
                </span>
              ) : (
                <span>{year} 年度尚無紀錄</span>
              )}
            </div>
          </>
        )}
      </div>

      {/* 3. SVG 繪圖本體 (12 個月份長條圖 vs 12 個月均折線走勢，viewBox 完全保持 340x150) */}
      <div className="w-full flex-1 flex items-center justify-center relative min-h-0">
        {activeTab === "calories" ? (
          <svg
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            className="w-full h-full max-h-34 overflow-visible touch-manipulation select-none"
            preserveAspectRatio="xMidYMid meet"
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
                  role="button"
                  tabIndex={0}
                  aria-label={`${year} 年 ${bar.monthLabel}，月均 ${bar.avgCalories} 大卡，點擊檢視該月`}
                  onClick={() => onSelectMonth(bar.monthIndex)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectMonth(bar.monthIndex);
                    }
                  }}
                  className="cursor-pointer group"
                >
                  {/* 1. 透明點擊感應熱區 */}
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
                    className="text-muted/20"
                  />

                  {/* 3. 當月攝取柱體 */}
                  {bar.height > 0 && (
                    <rect
                      x={bar.x}
                      y={bar.y}
                      width={BAR_WIDTH}
                      height={bar.height}
                      rx={CORNER_RADIUS}
                      className={`transition-[fill,opacity] duration-150 ${
                        bar.isCurrentMonth
                          ? "fill-foreground"
                          : bar.isOver
                          ? "fill-danger-fill/90 hover:fill-danger-fill"
                          : "fill-primary/80 hover:fill-primary"
                      }`}
                    />
                  )}

                  {/* 4. 柱頂月均數值文字標籤 */}
                  {bar.avgCalories > 0 && (
                    <text
                      x={bar.x + BAR_WIDTH / 2}
                      y={bar.y - 4}
                      textAnchor="middle"
                      className={`text-[9px] font-mono select-none ${
                        bar.isCurrentMonth
                          ? "font-bold fill-foreground"
                          : "fill-muted-foreground/90"
                      }`}
                    >
                      {bar.avgCalories}
                    </text>
                  )}

                  {/* 5. 當月正圓游標指示點 */}
                  {bar.isCurrentMonth && (
                    <circle
                      cx={bar.x + BAR_WIDTH / 2}
                      cy={BOTTOM_BASELINE + 4}
                      r={2}
                      className="fill-foreground"
                    />
                  )}

                  {/* 6. X 軸月份名稱 */}
                  <text
                    x={bar.x + BAR_WIDTH / 2}
                    y={BOTTOM_BASELINE + 16}
                    textAnchor="middle"
                    className={`text-[9px] font-sans select-none ${
                      bar.isCurrentMonth
                        ? "font-bold fill-foreground"
                        : "fill-muted-foreground"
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
              className="text-border/70 stroke-1"
            />
          </svg>
        ) : (
          /* 年度體態 12 個月折線走勢圖 */
          <svg
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            className="w-full h-full max-h-34 overflow-visible touch-manipulation select-none"
            preserveAspectRatio="xMidYMid meet"
          >
            {/* 目標參考虛線 */}
            {metricTargetY !== null && (
              <line
                x1="10"
                y1={metricTargetY}
                x2={SVG_WIDTH - 10}
                y2={metricTargetY}
                stroke="var(--color-border)"
                strokeDasharray="4 3"
                strokeWidth="1.2"
              />
            )}

            {/* 無紀錄提示 */}
            {metricCoords.filter((c) => c.y !== null).length === 0 ? (
              <text
                x={SVG_WIDTH / 2}
                y={SVG_HEIGHT / 2}
                textAnchor="middle"
                className="text-xs fill-muted-foreground/80 select-none"
                fontSize="11"
              >
                {year} 年度尚無身體指標紀錄
              </text>
            ) : (
              <>
                {/* 連線折線 */}
                {metricPolyline && (
                  <polyline
                    fill="none"
                    stroke="var(--color-foreground)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={metricPolyline}
                  />
                )}

                {/* 12 個月份端點與點擊區 */}
                {metricCoords.map((m) => {
                  return (
                    <g
                      key={m.monthIndex}
                      role="button"
                      tabIndex={0}
                      aria-label={`${year} 年 ${m.monthLabel}${typeof m.avgValue === "number" ? `，月均 ${m.avgValue} ${unit}` : "，無紀錄"}，點擊檢視該月`}
                      onClick={() => onSelectMonth(m.monthIndex)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectMonth(m.monthIndex);
                        }
                      }}
                      className="cursor-pointer group"
                    >
                      {/* 透明全列觸控熱區 */}
                      <rect
                        x={m.slotX}
                        y={TOP_PADDING}
                        width={m.slotWidth}
                        height={BOTTOM_BASELINE - TOP_PADDING + 18}
                        fill="transparent"
                      />

                      {/* 當月垂直高亮線 */}
                      {m.isCurrentMonth && (
                        <line
                          x1={m.x}
                          y1={TOP_PADDING - 4}
                          x2={m.x}
                          y2={BOTTOM_BASELINE + 4}
                          stroke="var(--color-border)"
                          strokeDasharray="2 2"
                          strokeWidth="1"
                        />
                      )}

                      {/* 實體數值點與端點圓圈 */}
                      {m.y !== null && (
                        <>
                          <circle
                            cx={m.x}
                            cy={m.y}
                            r={m.isCurrentMonth ? 5 : 3.5}
                            fill="var(--color-background)"
                            stroke="var(--color-foreground)"
                            strokeWidth={m.isCurrentMonth ? "2.5" : "1.8"}
                            className="transition-[r,stroke-width]"
                          />

                          {/* 圓點上方標註月均數值 */}
                          <text
                            x={m.x}
                            y={m.y - 7}
                            textAnchor="middle"
                            fontSize="9"
                            fontWeight={m.isCurrentMonth ? "700" : "500"}
                            className={
                              m.isCurrentMonth
                                ? "fill-foreground font-mono"
                                : "fill-muted-foreground font-mono"
                            }
                          >
                            {m.avgValue}
                          </text>
                        </>
                      )}

                      {/* X 軸月份標籤 */}
                      <text
                        x={m.x}
                        y={BOTTOM_BASELINE + 16}
                        textAnchor="middle"
                        className={`text-[9px] font-sans select-none ${
                          m.isCurrentMonth
                            ? "font-bold fill-foreground"
                            : "fill-muted-foreground"
                        }`}
                      >
                        {m.monthLabel}
                      </text>
                    </g>
                  );
                })}
              </>
            )}

            {/* 底部水平基準線 */}
            <line
              x1="8"
              y1={BOTTOM_BASELINE}
              x2={SVG_WIDTH - 8}
              y2={BOTTOM_BASELINE}
              stroke="currentColor"
              className="text-border/70 stroke-1"
            />
          </svg>
        )}
      </div>

      {/* 4. 底部圖例說明列 */}
      <div className="flex items-center justify-between pt-1.5 text-[11px] text-muted-foreground border-t border-border/50 h-7.5 items-center">
        {activeTab === "calories" ? (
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
              <span className="w-2 h-2 rounded-xs bg-foreground inline-block" />
              <span>當前月</span>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full border border-foreground bg-background inline-block" />
              <span>月均點</span>
            </div>
            {currentTargetValue && (
              <div className="flex items-center gap-1">
                <span className="w-2.5 h-0 border-t border-dashed border-border inline-block" />
                <span>目標 {currentTargetValue} {unit}</span>
              </div>
            )}
          </div>
        )}
        <span className="text-[10px] text-muted-foreground/70">
          點選月份下鑽至該月
        </span>
      </div>
    </div>
  );
}
