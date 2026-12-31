"use client";

import { useState, useEffect, useRef } from "react";
import { Scale, Ruler, Check, Pencil, Plus, Info } from "lucide-react";
import { useCalo } from "@/components/providers/calo-provider";
import { WaistGuideModal } from "@/components/body-metrics/waist-guide-modal";
import {
  isValidWeight,
  isValidWaist,
  roundToOneDecimal,
  MIN_WEIGHT_KG,
  MAX_WEIGHT_KG,
  MIN_WAIST_CM,
  MAX_WAIST_CM,
} from "@/lib/body-metrics";

interface MetricQuickInputProps {
  selectedDate: string; // YYYY-MM-DD
}

export function MetricQuickInput(props: MetricQuickInputProps) {
  const { selectedDate } = props;
  const { metrics, metricSettings, saveDailyMetric } = useCalo();

  const [weightInput, setWeightInput] = useState("");
  const [waistInput, setWaistInput] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [isWaistGuideOpen, setIsWaistGuideOpen] = useState(false);

  const weightInputRef = useRef<HTMLInputElement | null>(null);
  const waistInputRef = useRef<HTMLInputElement | null>(null);

  // 取得當前選定日期的指標紀錄（若未被軟刪除）
  const currentMetric = metrics.find(function match(m) {
    return m.date === selectedDate && !m.deletedAt;
  });

  const hasRecorded =
    currentMetric &&
    (typeof currentMetric.weightKg === "number" || typeof currentMetric.waistCm === "number");

  // 同步當前日期的既有紀錄至表單
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (currentMetric) {
      setWeightInput(
        typeof currentMetric.weightKg === "number" ? currentMetric.weightKg.toString() : ""
      );
      setWaistInput(
        typeof currentMetric.waistCm === "number" ? currentMetric.waistCm.toString() : ""
      );
      setIsEditing(false);
    } else {
      setWeightInput("");
      setWaistInput("");
      setIsEditing(true);
    }
  }, [currentMetric, selectedDate]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // 若體重與腰圍追蹤皆未啟用，零干擾不渲染
  if (!metricSettings.trackWeight && !metricSettings.trackWaist) {
    return null;
  }

  // 儲存當日身體數據
  async function handleSave() {
    let weightVal: number | undefined;
    let waistVal: number | undefined;

    if (metricSettings.trackWeight && weightInput.trim() !== "") {
      const parsed = parseFloat(weightInput);
      if (isValidWeight(parsed)) {
        weightVal = roundToOneDecimal(parsed);
      }
    }

    if (metricSettings.trackWaist && waistInput.trim() !== "") {
      const parsed = parseFloat(waistInput);
      if (isValidWaist(parsed)) {
        waistVal = roundToOneDecimal(parsed);
      }
    }

    // 若至少有一個有效數值或原有數值被清空，執行更新
    await saveDailyMetric({
      date: selectedDate,
      weightKg: weightVal,
      waistCm: waistVal,
    });

    setIsEditing(false);
    setSavedFeedback(true);
    setTimeout(function clearFeedback() {
      setSavedFeedback(false);
    }, 1500);
  }

  function handleCancelEdit() {
    if (currentMetric) {
      setWeightInput(
        typeof currentMetric.weightKg === "number" ? currentMetric.weightKg.toString() : ""
      );
      setWaistInput(
        typeof currentMetric.waistCm === "number" ? currentMetric.waistCm.toString() : ""
      );
      setIsEditing(false);
    }
  }

  function handleAddWeightClick() {
    setIsEditing(true);
    setTimeout(function focusWeight() {
      weightInputRef.current?.focus();
    }, 50);
  }

  function handleAddWaistClick() {
    setIsEditing(true);
    setTimeout(function focusWaist() {
      waistInputRef.current?.focus();
    }, 50);
  }

  return (
    <div className="w-full backdrop-blur-xl bg-card border border-border rounded-2xl px-2.5 py-2 shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)] transition-colors duration-150">
      {!isEditing && hasRecorded ? (
        // 已記錄模式：固定高度 h-9，切換至輸入模式 0px 垂直抖動
        <div className="flex items-center justify-between gap-2 h-9">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {/* 今日體態標題前綴 */}
            <span className="text-xs font-medium text-muted-foreground shrink-0">
              今日體態：
            </span>

            {/* 體重已記錄 */}
            {metricSettings.trackWeight && typeof currentMetric?.weightKg === "number" && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-muted rounded-full border border-border/80 text-xs text-foreground font-medium font-mono tabular-nums shrink-0">
                <Scale className="w-3.5 h-3.5 text-muted-foreground stroke-[1.8]" aria-hidden="true" />
                <span>{currentMetric.weightKg}</span>
                <span className="text-[10px] text-muted-foreground font-sans">kg</span>
              </div>
            )}

            {/* 體重開啟但未記錄 -> 顯示淺色引導膠囊 */}
            {metricSettings.trackWeight && typeof currentMetric?.weightKg !== "number" && (
              <button
                type="button"
                onClick={handleAddWeightClick}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-dashed border-input-border/70 text-xs text-muted-foreground hover:text-foreground hover:border-foreground/50 hover:bg-muted active:scale-95 transition-[transform,color,border-color,background-color] duration-150 shrink-0"
              >
                <Plus className="w-3 h-3 stroke-2" aria-hidden="true" />
                <span>體重</span>
              </button>
            )}

            {/* 腰圍已記錄 */}
            {metricSettings.trackWaist && typeof currentMetric?.waistCm === "number" && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-muted rounded-full border border-border/80 text-xs text-foreground font-medium font-mono tabular-nums shrink-0">
                <Ruler className="w-3.5 h-3.5 text-muted-foreground stroke-[1.8]" aria-hidden="true" />
                <span>{currentMetric.waistCm}</span>
                <span className="text-[10px] text-muted-foreground font-sans">cm</span>
              </div>
            )}

            {/* 腰圍開啟但未記錄 -> 顯示淺色引導膠囊 */}
            {metricSettings.trackWaist && typeof currentMetric?.waistCm !== "number" && (
              <button
                type="button"
                onClick={handleAddWaistClick}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-dashed border-input-border/70 text-xs text-muted-foreground hover:text-foreground hover:border-foreground/50 hover:bg-muted active:scale-95 transition-[transform,color,border-color,background-color] duration-150 shrink-0"
              >
                <Plus className="w-3 h-3 stroke-2" aria-hidden="true" />
                <span>腰圍</span>
              </button>
            )}

            {savedFeedback && (
              <span role="status" className="text-[11px] text-success font-medium animate-fade-in shrink-0">
                已儲存
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={function startEdit() {
              setIsEditing(true);
            }}
            className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground font-medium px-2 py-1 rounded-md hover:bg-muted active:scale-95 transition-[transform,color,background-color] duration-150 shrink-0"
          >
            <Pencil className="w-3 h-3 stroke-[1.8]" aria-hidden="true" />
            <span>修改</span>
          </button>
        </div>
      ) : (
        // 輸入模式：固定高度 h-9，與已記錄模式 1:1 等高零抖動
        <div className="flex items-center gap-2 h-9">
          {/* 標題前綴 */}
          <span className="text-xs font-medium text-muted-foreground shrink-0">
            今日體態：
          </span>

          <div className="flex items-center gap-2 flex-1 min-w-0">
            {metricSettings.trackWeight && (
              <div className="relative flex-1 min-w-0 flex items-center">
                <Scale className="absolute left-2.5 w-3.5 h-3.5 text-muted-foreground stroke-[1.8] pointer-events-none" aria-hidden="true" />
                <input
                  ref={weightInputRef}
                  type="number"
                  inputMode="decimal"
                  aria-label="今日體重 (kg)"
                  step="0.1"
                  min={MIN_WEIGHT_KG}
                  max={MAX_WEIGHT_KG}
                  placeholder="體重 (kg)"
                  value={weightInput}
                  onChange={function handleWeightChange(e) {
                    setWeightInput(e.target.value);
                  }}
                  onKeyDown={function handleKeyDown(e) {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleSave();
                    }
                  }}
                  className="w-full h-8 pl-8 pr-2 py-0 bg-surface border border-input-border/75 rounded-full text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 transition-[border-color,box-shadow] duration-150 shadow-xs font-mono tabular-nums"
                />
              </div>
            )}

            {metricSettings.trackWaist && (
              <div className="relative flex-1 min-w-0 flex items-center">
                <Ruler className="absolute left-2.5 w-3.5 h-3.5 text-muted-foreground stroke-[1.8] pointer-events-none" aria-hidden="true" />
                <input
                  ref={waistInputRef}
                  type="number"
                  inputMode="decimal"
                  aria-label="今日腰圍 (cm)"
                  step="0.1"
                  min={MIN_WAIST_CM}
                  max={MAX_WAIST_CM}
                  placeholder="腰圍 (cm)"
                  value={waistInput}
                  onChange={function handleWaistChange(e) {
                    setWaistInput(e.target.value);
                  }}
                  onKeyDown={function handleKeyDown(e) {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleSave();
                    }
                  }}
                  className="w-full h-8 pl-8 pr-7 py-0 bg-surface border border-input-border/75 rounded-full text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 transition-[border-color,box-shadow] duration-150 shadow-xs font-mono tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => setIsWaistGuideOpen(true)}
                  title="如何測量腰圍？"
                  aria-label="如何測量腰圍？"
                  className="absolute right-1.5 p-1 text-muted-foreground hover:text-foreground active:scale-90 transition-[transform,color] duration-150 rounded-full"
                >
                  <Info className="w-3.5 h-3.5 stroke-[1.8]" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center justify-center h-8 w-8 bg-primary text-primary-foreground rounded-full active:scale-90 transition-[transform,opacity] duration-150 hover:opacity-90 shadow-xs"
              title="儲存身體數據"
              aria-label="儲存身體數據"
            >
              <Check className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
            </button>

            {hasRecorded && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="inline-flex items-center justify-center h-8 w-8 text-muted-foreground hover:text-foreground text-xs rounded-full hover:bg-surface-subtle active:scale-90 transition-[transform,background-color,color] duration-150"
                title="取消"
                aria-label="取消編輯身體數據"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      )}

      {/* 腰圍測量指引彈窗 */}
      <WaistGuideModal
        isOpen={isWaistGuideOpen}
        onClose={() => setIsWaistGuideOpen(false)}
      />
    </div>
  );
}
