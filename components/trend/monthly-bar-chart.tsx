"use client";

import { useState, useMemo } from "react";
import {
  DayBarData,
  aggregateMonthlyMetricTrend,
} from "@/lib/trend-aggregator";
import { BodyMetricEntry, BodyMetricsSettings } from "@/lib/body-metrics";
import { useCalo } from "@/components/providers/calo-provider";

interface MonthlyBarChartProps {
  days: DayBarData[];               // 當月每日資料陣列 (28~31 筆)
  targetCalories: number;           // 每日目標熱量 (繪製目標虛線用)
  selectedDate: string;             // 當前選取的日期 (YYYY-MM-DD)
  onSelectDate: (dateStr: string) => void; // 點擊單日柱體之回呼函式
  metrics?: BodyMetricEntry[];      // 身體指標歷史紀錄
  metricSettings?: BodyMetricsSettings; // 身體指標開關與目標設定
  year?: number;                    // 當前檢視之年份
  month?: number;                   // 當前檢視之月份 (1~12)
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

/**
 * 月度趨勢圖表卡片 (MonthlyBarChart)
 * 支援「熱量赤字」長條圖與「體重走勢 / 腰圍變化」30 日平滑折線走勢切換
 * 嚴格遵循 DESIGN.md 與 ui-ux 權威規範，維護 100% 零高度抖動
 */
export function MonthlyBarChart(props: MonthlyBarChartProps) {
  const {
    days,
    targetCalories,
    selectedDate,
    onSelectDate,
    metrics = [],
    metricSettings = { trackWeight: false, trackWaist: false },
    year = new Date().getFullYear(),
    month = new Date().getMonth() + 1,
  } = props;

  const { getTargetForDate } = useCalo();
  const [activeTab, setActiveTab] = useState<"calories" | "weight" | "waist">("calories");
  const hasMultipleTabs = metricSettings.trackWeight || metricSettings.trackWaist;

  // 1. 動態計算當月每日熱量柱體幾何座標
  const { calculatedBars, targetY, selectedBarInfo } = useMemo(() => {
    const totalDays = days.length;
    const maxVal = Math.max(targetCalories, ...days.map((d) => d.calories), 500);
    const tY = BOTTOM_BASELINE - (targetCalories / maxVal) * MAX_BAR_HEIGHT;

    const horizontalMargin = 12;
    const availableWidth = SVG_WIDTH - horizontalMargin * 2;
    const step = availableWidth / totalDays;
    const barWidth = Math.max(5, Math.min(7, step - 3));

    const bars = days.map((day, idx) => {
      const x = horizontalMargin + idx * step + (step - barWidth) / 2;
      const slotX = horizontalMargin + idx * step;
      const slotWidth = step;
      const ratio = maxVal > 0 ? day.calories / maxVal : 0;
      const height = Math.min(MAX_BAR_HEIGHT, Math.max(day.calories > 0 ? 3 : 0, ratio * MAX_BAR_HEIGHT));
      const y = BOTTOM_BASELINE - height;
      const isSelected = day.dateStr === selectedDate;
      const dayNum = idx + 1;
      const refeedInfo = getTargetForDate(day.dateStr);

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
        isRefeed: refeedInfo.isRefeed,
        targetForDay: refeedInfo.target,
        isOver: day.calories > refeedInfo.target,
      };
    });

    const selectedBar = bars.find((b) => b.isSelected);
    const selectedInfo = selectedBar
      ? {
          x: selectedBar.x + selectedBar.width / 2,
          y: selectedBar.y,
          calories: selectedBar.calories,
          dateStr: selectedBar.dateStr,
          dayNum: selectedBar.dayNum,
          isRefeed: selectedBar.isRefeed,
          targetForDay: selectedBar.targetForDay,
        }
      : null;

    return { calculatedBars: bars, targetY: tY, selectedBarInfo: selectedInfo };
  }, [days, targetCalories, selectedDate, getTargetForDate]);

  // 2. 聚合月度體重與腰圍走勢數據
  const weightTrendData = useMemo(() => {
    return aggregateMonthlyMetricTrend(metrics, "weightKg", year, month, selectedDate);
  }, [metrics, year, month, selectedDate]);

  const waistTrendData = useMemo(() => {
    return aggregateMonthlyMetricTrend(metrics, "waistCm", year, month, selectedDate);
  }, [metrics, year, month, selectedDate]);

  // 3. 計算當前體態指標 (體重或腰圍) 的 SVG 幾何折線座標
  const currentMetricTrend = activeTab === "weight" ? weightTrendData : waistTrendData;
  const currentTargetValue = activeTab === "weight" ? metricSettings.targetWeightKg : undefined;
  const unit = activeTab === "weight" ? "kg" : "cm";

  const { metricCoords, metricPolyline, metricTargetY, selectedMetricPoint } = useMemo(() => {
    const points = currentMetricTrend.days;
    const recordedPoints = points.filter((p) => typeof p.value === "number");

    if (recordedPoints.length === 0) {
      return { metricCoords: [], metricPolyline: "", metricTargetY: null, selectedMetricPoint: null };
    }

    const values = recordedPoints.map((p) => p.value as number);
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

    const horizontalMargin = 12;
    const availableWidth = SVG_WIDTH - horizontalMargin * 2;
    const step = availableWidth / points.length;

    const coords = points.map((p, idx) => {
      const x = horizontalMargin + idx * step + step / 2;
      let y: number | null = null;
      if (typeof p.value === "number") {
        const ratio = (p.value - computedYMin) / range;
        y = BOTTOM_BASELINE - ratio * MAX_BAR_HEIGHT;
      }
      return {
        ...p,
        x,
        y,
        slotX: horizontalMargin + idx * step,
        slotWidth: step,
      };
    });

    const validCoords = coords.filter((c) => c.y !== null);
    const polyline = validCoords.map((c) => `${c.x},${c.y}`).join(" ");
    const selectedPt = coords.find((c) => c.isSelected && typeof c.value === "number") || null;

    return {
      metricCoords: coords,
      metricPolyline: polyline,
      metricTargetY: targetLineY,
      selectedMetricPoint: selectedPt,
    };
  }, [currentMetricTrend, currentTargetValue]);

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
          <span className="text-xs font-semibold text-foreground">月度飲食節奏</span>
        )}

        {/* 右側目標或狀態標示 */}
        {activeTab === "calories" && (
          <span className="text-[11px] text-muted-foreground font-mono">
            目標 {targetCalories} kcal
          </span>
        )}
      </div>

      {/* 2. 統一指標摘要列 (固定高度 h-5，嚴格防範切換時垂直抖動) */}
      <div className="flex items-center justify-between text-[11px] h-5 px-0.5">
        {activeTab === "calories" && (() => {
          // 方案 1：宏觀優先＋互動下挗
          // 預設狀態：本月日均 + 達標天數（宏觀）
          // 選取狀態：使用者主動點擊柱體後切換呈現選取日資訊（微觀）
          const activedays = days.filter((d) => d.calories > 0);
          const monthAvg = activedays.length > 0
            ? Math.round(activedays.reduce((s, d) => s + d.calories, 0) / activedays.length)
            : null;
          const goalDays = days.filter((d) => d.calories > 0 && d.calories <= targetCalories).length;
          const recordedDays = activedays.length;

          if (selectedBarInfo && selectedBarInfo.calories > 0) {
            // 選取狀態：語意明確的單日呈現
            const dateObj = new Date(selectedBarInfo.dateStr + "T00:00:00");
            const mLabel = dateObj.getMonth() + 1;
            const dLabel = dateObj.getDate();
            const effectiveTarget = selectedBarInfo.targetForDay || targetCalories;
            const deficit = effectiveTarget - selectedBarInfo.calories;
            return (
              <>
                <div className="flex items-center gap-1">
                  <span className="font-semibold text-foreground tabular-nums">
                    選取 {mLabel}/{dLabel}
                  </span>
                  {selectedBarInfo.isRefeed && (
                    <span className="text-[10px] font-sans font-semibold text-warning bg-warning-fill/12 px-1 rounded border border-warning-fill/25">
                      ⭐ 重置日
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 font-mono tabular-nums">
                  <span className={`font-semibold ${
                    selectedBarInfo.calories <= effectiveTarget ? "text-foreground" : "text-danger"
                  }`}>
                    {selectedBarInfo.calories} kcal
                  </span>
                  {deficit !== 0 && (
                    <span className={`${
                      deficit > 0 ? "text-success" : "text-danger"
                    } text-muted-foreground`}>
                      ({deficit > 0 ? "-" : "+"}{Math.abs(deficit)})
                    </span>
                  )}
                </div>
              </>
            );
          }

          // 預設狀態：宏觀月均 + 達標天數
          return (
            <>
              <span className="font-semibold text-foreground">
                {recordedDays > 0 ? "本月日均" : "本月尚無記錄"}
              </span>
              {monthAvg !== null ? (
                <div className="flex items-center gap-1.5 font-mono tabular-nums">
                  <span className="font-semibold text-foreground">{monthAvg} kcal</span>
                  <span className="text-muted-foreground">· 達標 {goalDays}/{recordedDays} 天</span>
                </div>
              ) : (
                <span className="text-muted-foreground">點選柱體看單日</span>
              )}
            </>
          );
        })()}

        {activeTab === "weight" && (
          <>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground">當月體重走勢</span>
              {weightTrendData.stats.monthChange !== undefined && (
                <span
                  className={`font-mono font-medium px-1.5 py-0.5 rounded-sm ${
                    weightTrendData.stats.monthChange < 0
                      ? "bg-muted text-success font-semibold"
                      : weightTrendData.stats.monthChange > 0
                      ? "bg-muted text-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {weightTrendData.stats.monthChange < 0
                    ? `↓ ${Math.abs(weightTrendData.stats.monthChange)} kg`
                    : weightTrendData.stats.monthChange > 0
                    ? `↑ ${weightTrendData.stats.monthChange} kg`
                    : "持平"}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 font-mono text-muted-foreground">
              {selectedMetricPoint ? (
                <span>
                  {selectedMetricPoint.dayNum} 日: <strong className="text-foreground font-semibold">{selectedMetricPoint.value}</strong> kg
                </span>
              ) : weightTrendData.stats.latestValue !== undefined ? (
                <span>最新 {weightTrendData.stats.latestValue} kg</span>
              ) : (
                <span>當月尚無紀錄</span>
              )}
              {metricSettings.targetWeightKg && weightTrendData.stats.latestValue !== undefined && !selectedMetricPoint ? (
                <span>
                  {" · "}
                  {weightTrendData.stats.latestValue === metricSettings.targetWeightKg
                    ? "已達目標"
                    : `距目標 ${Math.abs(
                        Math.round(
                          (weightTrendData.stats.latestValue - metricSettings.targetWeightKg) * 10
                        ) / 10
                      )} kg`}
                </span>
              ) : null}
            </div>
          </>
        )}

        {activeTab === "waist" && (
          <>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground">當月腰圍走勢</span>
              {waistTrendData.stats.monthChange !== undefined && (
                <span
                  className={`font-mono font-medium px-1.5 py-0.5 rounded-sm ${
                    waistTrendData.stats.monthChange < 0
                      ? "bg-muted text-success font-semibold"
                      : waistTrendData.stats.monthChange > 0
                      ? "bg-muted text-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {waistTrendData.stats.monthChange < 0
                    ? `↓ ${Math.abs(waistTrendData.stats.monthChange)} cm`
                    : waistTrendData.stats.monthChange > 0
                    ? `↑ ${waistTrendData.stats.monthChange} cm`
                    : "持平"}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 font-mono text-muted-foreground">
              {selectedMetricPoint ? (
                <span>
                  {selectedMetricPoint.dayNum} 日: <strong className="text-foreground font-semibold">{selectedMetricPoint.value}</strong> cm
                </span>
              ) : waistTrendData.stats.latestValue !== undefined ? (
                <span>最新 {waistTrendData.stats.latestValue} cm</span>
              ) : (
                <span>當月尚無紀錄</span>
              )}
            </div>
          </>
        )}
      </div>

      {/* 3. SVG 繪圖本體 (熱量長條圖 vs 體態折線走勢，viewBox 完全保持 340x150) */}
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

            {/* 遍歷渲染每日長條柱 */}
            {calculatedBars.map((bar) => {
              return (
                <g
                  key={bar.dateStr}
                  role="button"
                  tabIndex={0}
                  aria-label={`${bar.dateStr}，攝取 ${bar.calories} 大卡`}
                  onClick={() => onSelectDate(bar.dateStr)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectDate(bar.dateStr);
                    }
                  }}
                  className="cursor-pointer group"
                >
                  {/* 週末淡灰色槽 */}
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

                  {/* 透明感應熱區 (整列觸控) */}
                  <rect
                    x={bar.slotX}
                    y={TOP_PADDING}
                    width={bar.slotWidth}
                    height={BOTTOM_BASELINE - TOP_PADDING + 18}
                    fill="transparent"
                  />

                  {/* 柱體背景淡色軌道 */}
                  <rect
                    x={bar.x}
                    y={TOP_PADDING}
                    width={bar.width}
                    height={MAX_BAR_HEIGHT}
                    rx={CORNER_RADIUS}
                    fill="currentColor"
                    className="text-muted/20"
                  />

                  {/* 若為代謝重置日，頂部微標金星 ★ */}
                  {bar.isRefeed && (
                    <text
                      x={bar.x + bar.width / 2}
                      y={TOP_PADDING - 4}
                      textAnchor="middle"
                      className="text-[8px] fill-warning-fill font-bold select-none"
                    >
                      ★
                    </text>
                  )}

                  {/* 實際攝取熱量柱 */}
                  {bar.height > 0 && (
                    <rect
                      x={bar.x}
                      y={bar.y}
                      width={bar.width}
                      height={bar.height}
                      rx={CORNER_RADIUS}
                      className={`transition-[fill,opacity] duration-150 ${
                        bar.isSelected
                          ? "fill-foreground"
                          : bar.isOver
                          ? "fill-danger-fill/90 hover:fill-danger-fill"
                          : bar.isRefeed
                          ? "fill-warning-fill/85 hover:fill-warning-fill"
                          : "fill-primary/80 hover:fill-primary"
                      }`}
                    />
                  )}

                  {/* 選中日底座游標點 */}
                  {bar.isSelected && (
                    <circle
                      cx={bar.x + bar.width / 2}
                      cy={BOTTOM_BASELINE + 4}
                      r={2}
                      className="fill-foreground"
                    />
                  )}

                  {/* X 軸日期刻度 (每 5 天與最後一日顯示) */}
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
              className="text-border/70 stroke-1"
            />
          </svg>
        ) : (
          /* 體態 30 日折線走勢圖 */
          <svg
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            className="w-full h-full max-h-34 overflow-visible touch-manipulation select-none"
            preserveAspectRatio="xMidYMid meet"
          >
            {/* 目標參考水平虛線 */}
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

            {/* 當月無紀錄提示 */}
            {metricCoords.filter((c) => c.y !== null).length === 0 ? (
              <text
                x={SVG_WIDTH / 2}
                y={SVG_HEIGHT / 2}
                textAnchor="middle"
                className="text-xs fill-muted-foreground/80 select-none"
                fontSize="11"
              >
                當月尚無身體指標紀錄
              </text>
            ) : (
              <>
                {/* 30 日連線折線 */}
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

                {/* 逐日端點與感應區 */}
                {metricCoords.map((point) => {
                  return (
                    <g
                      key={point.dateStr}
                      role="button"
                      tabIndex={0}
                      aria-label={`${point.dateStr}${typeof point.value === "number" ? `，${point.value} ${unit}` : "，無紀錄"}`}
                      onClick={() => onSelectDate(point.dateStr)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectDate(point.dateStr);
                        }
                      }}
                      className="cursor-pointer group"
                    >
                      {/* 週末淡灰色槽 */}
                      {point.isWeekend && (
                        <rect
                          x={point.slotX + 0.5}
                          y={TOP_PADDING}
                          width={point.slotWidth - 1}
                          height={BOTTOM_BASELINE - TOP_PADDING}
                          fill="currentColor"
                          className="text-muted/15"
                          rx={1}
                        />
                      )}

                      {/* 透明全列觸控熱區 */}
                      <rect
                        x={point.slotX}
                        y={TOP_PADDING}
                        width={point.slotWidth}
                        height={BOTTOM_BASELINE - TOP_PADDING + 18}
                        fill="transparent"
                      />

                      {/* 選中時的垂直高亮輔助線 */}
                      {point.isSelected && (
                        <line
                          x1={point.x}
                          y1={TOP_PADDING - 4}
                          x2={point.x}
                          y2={BOTTOM_BASELINE + 4}
                          stroke="var(--color-border)"
                          strokeDasharray="2 2"
                          strokeWidth="1"
                        />
                      )}

                      {/* 實體數值點 */}
                      {point.y !== null && (
                        <>
                          <circle
                            cx={point.x}
                            cy={point.y}
                            r={point.isSelected ? 4.5 : 2.8}
                            fill="var(--color-background)"
                            stroke="var(--color-foreground)"
                            strokeWidth={point.isSelected ? "2.2" : "1.6"}
                            className="transition-[r,stroke-width]"
                          />

                          {/* 選中時於點上方標註數值 */}
                          {point.isSelected && (
                            <text
                              x={point.x}
                              y={point.y - 7}
                              textAnchor="middle"
                              fontSize="9"
                              fontWeight="600"
                              className="fill-foreground font-mono"
                            >
                              {point.value}
                            </text>
                          )}
                        </>
                      )}

                      {/* X 軸日期刻度 (每 5 天與最後一日對齊) */}
                      {(point.dayNum === 1 || point.dayNum % 5 === 0 || point.dayNum === metricCoords.length) && (
                        <text
                          x={point.x}
                          y={BOTTOM_BASELINE + 16}
                          textAnchor="middle"
                          className={`text-[9px] font-mono select-none ${
                            point.isSelected
                              ? "font-bold fill-foreground"
                              : "fill-muted-foreground/80"
                          }`}
                        >
                          {point.dayNum}
                        </text>
                      )}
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
              <span className="w-2 h-2 rounded-xs bg-muted/30 border border-muted/50 inline-block" />
              <span>週末槽</span>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full border border-foreground bg-background inline-block" />
              <span>紀錄點</span>
            </div>
            {currentTargetValue && (
              <div className="flex items-center gap-1">
                <span className="w-2.5 h-0 border-t border-dashed border-border inline-block" />
                <span>目標 {currentTargetValue} {unit}</span>
              </div>
            )}
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-xs bg-muted/30 border border-muted/50 inline-block" />
              <span>週末槽</span>
            </div>
          </div>
        )}
        <span className="text-[10px] text-muted-foreground/70">
          點選日期查看明細
        </span>
      </div>
    </div>
  );
}
