"use client";

import { useState } from "react";
import Link from "next/link";
import { TrendingUp, Star, CheckCircle2 } from "lucide-react";

interface CalorieProgressProps {
  currentCalories: number;
  targetCalories: number;
  currentProtein?: number;
  targetProteinRange?: { min: number; max: number } | null;
  onUpdateTarget: (newTarget: number) => void;
  isRefeedDay?: boolean;
  tdeeAnchored?: boolean;
}

export function CalorieProgress(props: CalorieProgressProps) {
  const {
    currentCalories,
    targetCalories,
    currentProtein = 0,
    targetProteinRange,
    onUpdateTarget,
    isRefeedDay = false,
    tdeeAnchored = false,
  } = props;

  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(targetCalories.toString());

  function calculatePercentage(current: number, target: number): number {
    if (target <= 0) return 0;
    const ratio = Math.round((current / target) * 100);
    return Math.min(Math.max(ratio, 0), 100);
  }

  function checkIsOver(current: number, target: number): boolean {
    return current > target;
  }

  function handleStartEdit() {
    setEditValue(targetCalories.toString());
    setIsEditing(true);
  }

  function handleCancelEdit() {
    setIsEditing(false);
    setEditValue(targetCalories.toString());
  }

  function handleEditChange(e: React.ChangeEvent<HTMLInputElement>) {
    setEditValue(e.target.value);
  }

  function handleSaveTarget(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = parseInt(editValue, 10);
    if (isNaN(parsed) || parsed < 500 || parsed > 10000) {
      return;
    }
    onUpdateTarget(parsed);
    setIsEditing(false);
  }

  const isOver = checkIsOver(currentCalories, targetCalories);
  const percentage = calculatePercentage(currentCalories, targetCalories);
  const diffCalories = Math.abs(targetCalories - currentCalories);

  // Apple Health 精密環形儀表參數 (半徑 45px, 圓周長 C ≈ 282.74, 筆觸 7.5px)
  const RADIUS = 45;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
  const strokeDashoffset = isOver
    ? 0
    : CIRCUMFERENCE - (percentage / 100) * CIRCUMFERENCE;

  // 蛋白質達成率
  const proteinMin = targetProteinRange?.min ?? 0;
  const proteinPercentage = proteinMin > 0
    ? Math.min(Math.round((currentProtein / proteinMin) * 100), 100)
    : 0;
  const isProteinReached = proteinMin > 0 && currentProtein >= proteinMin;

  return (
    <section className="relative overflow-hidden backdrop-blur-2xl bg-white/80 dark:bg-zinc-900/80 border border-white/60 dark:border-white/10 rounded-3xl p-4.5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.25)] flex flex-col gap-3.5 transition-all">
      {/* 代謝重置日專屬香檳金柔光膠囊 */}
      {isRefeedDay && (
        <div className="flex items-center justify-between px-3 py-1.5 rounded-full bg-gradient-to-r from-amber-500/10 via-amber-400/15 to-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 text-xs">
          <div className="flex items-center gap-1.5">
            <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500 shrink-0" />
            <span className="font-semibold tracking-tight">代謝重置日 (Refeed Day)</span>
          </div>
          <span className="text-[11px] text-amber-700/90 dark:text-amber-300/90 font-medium">
            {tdeeAnchored ? "對齊 TDEE 維持熱量" : "策略補充肝醣"}
          </span>
        </div>
      )}

      {/* 主體視覺：Apple Health Activity Ring 雙軸核心排版 */}
      <div className="flex items-center gap-4 sm:gap-6">
        {/* 左側：Apple 環形進度儀表 (注入精緻微漸層與水潤柔光) */}
        <div className="relative shrink-0 flex items-center justify-center w-[114px] h-[114px]">
          <svg className="w-full h-full -rotate-90 transform drop-shadow-[0_2px_4px_rgba(0,0,0,0.02)]" viewBox="0 0 114 114">
            <defs>
              {/* 健康翡翠綠微漸層 */}
              <linearGradient id="appleHealthGreen" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#30d158" />
                <stop offset="100%" stopColor="#25a244" />
              </linearGradient>

              {/* 重置日香檳琥珀金微漸層 */}
              <linearGradient id="appleAmberGold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fbbf24" />
                <stop offset="100%" stopColor="#f59e0b" />
              </linearGradient>

              {/* 超標珊瑚紅微漸層 */}
              <linearGradient id="appleCoralRed" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ff453a" />
                <stop offset="100%" stopColor="#e02d23" />
              </linearGradient>
            </defs>

            {/* 底層極淺純淨軌跡環 */}
            <circle
              cx="57"
              cy="57"
              r={RADIUS}
              strokeWidth="7.5"
              fill="transparent"
              className="text-black/[0.04] dark:text-white/[0.08] stroke-current"
            />

            {/* 動態漸層進度圓環 */}
            <circle
              cx="57"
              cy="57"
              r={RADIUS}
              strokeWidth="7.5"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="transparent"
              stroke={
                isOver
                  ? "url(#appleCoralRed)"
                  : isRefeedDay
                  ? "url(#appleAmberGold)"
                  : "url(#appleHealthGreen)"
              }
              className="transition-all duration-700 ease-out"
            />
          </svg>

          {/* 儀表盤核心資訊：剩餘/超標額度 */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center select-none pointer-events-none">
            <span className="text-[10px] uppercase font-semibold tracking-wider text-muted-foreground/80">
              {isOver ? "超標" : "剩餘"}
            </span>
            <span
              className={`text-[22px] font-bold font-mono tabular-nums leading-none tracking-tight my-0.5 ${
                isOver ? "text-danger" : "text-foreground"
              }`}
            >
              {diffCalories}
            </span>
            <span className="text-[10px] text-muted-foreground font-medium">kcal</span>
          </div>
        </div>

        {/* 右側：宏觀數據與指標群 */}
        <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5 gap-2.5">
          {/* 首行：今日已攝取標題 + 7 日趨勢膠囊 */}
          <div className="flex items-center justify-between gap-1">
            <span className="text-xs font-medium text-muted-foreground">
              今日已攝取
            </span>
            <Link
              href="/trend"
              className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full border border-black/[0.06] dark:border-white/10 bg-black/[0.03] dark:bg-white/[0.05] hover:bg-black/[0.06] text-muted-foreground hover:text-foreground transition active:scale-95 shrink-0"
            >
              <TrendingUp className="w-3 h-3 stroke-[2]" />
              <span>趨勢</span>
            </Link>
          </div>

          {/* 第二行：核心大數字與百分比 */}
          <div className="flex items-baseline gap-2">
            <div className="flex items-baseline gap-1">
              <span className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground font-mono tabular-nums">
                {currentCalories}
              </span>
              <span className="text-xs text-muted-foreground">kcal</span>
            </div>
            <span className="text-xs font-mono font-medium text-muted-foreground/80 tabular-nums">
              ({percentage}%)
            </span>
          </div>

          {/* 第三行：蛋白質微儀表膠囊 */}
          <div className="flex flex-col gap-1.5 pt-1 border-t border-black/[0.04] dark:border-white/[0.06]">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <span>蛋白質</span>
                <span className="font-semibold text-foreground font-mono tabular-nums">
                  {Math.round(currentProtein * 10) / 10}g
                </span>
                {isProteinReached && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
                )}
              </div>
              {targetProteinRange && targetProteinRange.min > 0 && (
                <span className="text-[10px] text-muted-foreground/80 font-mono">
                  目標 {targetProteinRange.min}g
                </span>
              )}
            </div>

            {/* 蛋白質細緻微膠囊進度條 */}
            {targetProteinRange && targetProteinRange.min > 0 && (
              <div className="h-1.5 w-full bg-black/[0.04] dark:bg-white/[0.06] rounded-full overflow-hidden">
                <div
                  style={{ width: `${proteinPercentage}%` }}
                  className={`h-full rounded-full transition-all duration-500 ${
                    isProteinReached ? "bg-success" : "bg-foreground/70"
                  }`}
                />
              </div>
            )}
          </div>

          {/* 第四行：目標熱量快捷編輯 (支援行內即時切換) */}
          <div className="flex items-center justify-between text-xs text-muted-foreground pt-0.5">
            {isEditing ? (
              <form onSubmit={handleSaveTarget} className="flex items-center gap-1.5 w-full">
                <input
                  type="number"
                  value={editValue}
                  onChange={handleEditChange}
                  min="500"
                  max="10000"
                  step="50"
                  required
                  autoFocus
                  className="w-20 bg-white dark:bg-zinc-800 border border-black/15 dark:border-white/15 text-foreground rounded-full px-2.5 py-0.5 text-xs text-right font-mono focus:outline-none focus:ring-2 focus:ring-black/10"
                />
                <span className="text-xs font-mono">kcal</span>
                <button
                  type="submit"
                  className="text-foreground hover:underline text-xs font-semibold px-1"
                >
                  儲存
                </button>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="text-muted-foreground hover:underline text-xs px-1"
                >
                  取消
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={handleStartEdit}
                title="點擊修改每日目標熱量"
                className="hover:text-foreground transition inline-flex items-center gap-1 text-[11px] group"
              >
                <span>{isRefeedDay ? `⭐ 重置目標: ${targetCalories} kcal` : `每日目標: ${targetCalories} kcal`}</span>
                <span className="text-[10px] text-muted-foreground underline underline-offset-2 group-hover:text-foreground">
                  修改
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
