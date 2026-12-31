"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { TrendingUp, Star, CheckCircle2 } from "lucide-react";
import { motion, useSpring, AnimatePresence, useReducedMotion } from "motion/react";

interface CalorieProgressProps {
  currentCalories: number;
  targetCalories: number;
  currentProtein?: number;
  targetProteinRange?: { min: number; max: number } | null;
  onUpdateTarget: (newTarget: number) => void;
  onOpenTdee?: () => void;
  hasProfile?: boolean;
  isRefeedDay?: boolean;
  tdeeAnchored?: boolean;
}

/**
 * 物理彈簧動態數字計數器 (Spring Number Counter)
 * 數值變動時以 Apple 阻尼彈簧物理平滑滾動，支援整數與浮點小數
 */
function SpringNumber({
  value,
  decimals = 0,
  className,
}: {
  value: number;
  decimals?: number;
  className?: string;
}) {
  const spring = useSpring(value, {
    stiffness: 85,
    damping: 18,
    mass: 0.6,
  });
  const [displayValue, setDisplayValue] = useState(() =>
    decimals > 0 ? value.toFixed(decimals) : Math.round(value).toString()
  );

  useEffect(() => {
    spring.set(value);
  }, [value, spring]);

  useEffect(() => {
    return spring.on("change", (latest) => {
      if (decimals > 0) {
        setDisplayValue(latest.toFixed(decimals));
      } else {
        setDisplayValue(Math.round(latest).toString());
      }
    });
  }, [spring, decimals]);

  return <span className={className}>{displayValue}</span>;
}

export function CalorieProgress(props: CalorieProgressProps) {
  const {
    currentCalories,
    targetCalories,
    currentProtein = 0,
    targetProteinRange,
    onUpdateTarget,
    onOpenTdee,
    hasProfile = false,
    isRefeedDay = false,
    tdeeAnchored = false,
  } = props;

  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(targetCalories.toString());
  const prefersReducedMotion = useReducedMotion();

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

  // Apple Health 精密環形儀表幾何參數 (直徑 114px, 半徑 45px)
  const RADIUS = 45;

  // 目標進度比率 (0 ~ 1)
  const targetRatio = isOver ? 1 : Math.min(percentage / 100, 1);
  const springProgress = useSpring(targetRatio, {
    stiffness: 60,
    damping: 20,
    mass: 0.9,
  });

  useEffect(() => {
    springProgress.set(targetRatio);
  }, [targetRatio, springProgress]);

  // 蛋白質達成率
  const proteinMin = targetProteinRange?.min ?? 0;
  const proteinPercentage = proteinMin > 0
    ? Math.min(Math.round((currentProtein / proteinMin) * 100), 100)
    : 0;
  const isProteinReached = proteinMin > 0 && currentProtein >= proteinMin;

  return (
    <section className="relative overflow-hidden backdrop-blur-2xl bg-card border border-border rounded-3xl p-4.5 shadow-[0_8px_30px_rgba(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.35)] flex flex-col gap-3.5 transition-colors duration-150">
      {/* 代謝重置日專屬香檳金柔光膠囊 */}
      {isRefeedDay && (
        <div className="flex items-center justify-between px-3 py-1.5 rounded-full bg-warning-fill/12 border border-warning-fill/25 text-warning text-xs">
          <div className="flex items-center gap-1.5">
            <Star className="w-3.5 h-3.5 fill-warning-fill text-warning-fill shrink-0" aria-hidden="true" />
            <span className="font-semibold tracking-tight">代謝重置日 (Refeed Day)</span>
          </div>
          <span className="text-[11px] text-warning font-medium">
            {tdeeAnchored ? "對齊 TDEE 維持熱量" : "策略補充肝醣"}
          </span>
        </div>
      )}

      {/* 主體視覺：Apple Health Activity Ring 雙軸核心排版 */}
      <div className="flex items-center gap-4 sm:gap-6">
        {/* 左側：Apple 環形流體彈簧儀表 (Motion 14 驅動物理流體) */}
        <div className="relative shrink-0 flex items-center justify-center w-28.5 h-28.5">
          {/* 背景水潤微光：遵循 prefers-reduced-motion，減少動態時改為靜態微光 */}
          {isOver ? (
            prefersReducedMotion ? (
              <div className="absolute inset-1.5 rounded-full bg-danger-fill/15 blur-md pointer-events-none" />
            ) : (
              <motion.div
                animate={{ opacity: [0.15, 0.28, 0.15], scale: [0.98, 1.03, 0.98] }}
                transition={{ repeat: Infinity, duration: 3.5, ease: "easeInOut" }}
                className="absolute inset-1.5 rounded-full bg-danger-fill/20 blur-md pointer-events-none"
              />
            )
          ) : percentage >= 90 ? (
            prefersReducedMotion ? (
              <div
                className={`absolute inset-1.5 rounded-full blur-md pointer-events-none ${
                  isRefeedDay ? "bg-warning-fill/20" : "bg-success-fill/18"
                }`}
              />
            ) : (
              <motion.div
                animate={{ opacity: [0.2, 0.45, 0.2], scale: [0.97, 1.04, 0.97] }}
                transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
                className={`absolute inset-1.5 rounded-full blur-md pointer-events-none ${
                  isRefeedDay ? "bg-warning-fill/25" : "bg-success-fill/20"
                }`}
              />
            )
          ) : null}

          <svg className="w-full h-full -rotate-90 transform drop-shadow-[0_2px_4px_rgba(0,0,0,0.02)]" viewBox="0 0 114 114" aria-hidden="true">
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
              className="text-surface-subtle stroke-current"
            />

            {/* Motion 流體彈簧進度圓環 */}
            <motion.circle
              cx="57"
              cy="57"
              r={RADIUS}
              strokeWidth="7.5"
              strokeLinecap="round"
              fill="transparent"
              stroke={
                isOver
                  ? "url(#appleCoralRed)"
                  : isRefeedDay
                  ? "url(#appleAmberGold)"
                  : "url(#appleHealthGreen)"
              }
              style={{
                pathLength: springProgress,
              }}
            />
          </svg>

          {/* 儀表盤核心資訊：狀態膠囊 + 彈簧數字計數器 + kcal */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center select-none pointer-events-none">
            {/* 狀態切換動態 (AnimatePresence 平滑滑入滑出) */}
            <div className="h-4 flex items-center justify-center">
              <AnimatePresence mode="wait">
                <motion.span
                  key={isOver ? "over" : "remaining"}
                  initial={{ opacity: 0, y: -3, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 3, scale: 0.92 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className={`text-[10px] uppercase font-semibold tracking-wider leading-none px-2 py-0.5 rounded-full ${
                    isOver
                      ? "bg-danger/12 text-danger font-bold"
                      : "text-muted-foreground"
                  }`}
                >
                  {isOver ? "超標" : "剩餘"}
                </motion.span>
              </AnimatePresence>
            </div>

            {/* 核心差距數字：Spring 物理滾動計數 */}
            <div className="my-0.5 flex items-baseline justify-center">
              <SpringNumber
                value={diffCalories}
                className={`text-[23px] sm:text-[24px] font-bold font-mono tabular-nums leading-none tracking-tight ${
                  isOver ? "text-danger" : "text-foreground"
                }`}
              />
            </div>

            <span className="text-[10px] text-muted-foreground font-medium leading-none">
              kcal
            </span>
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
              transitionTypes={["nav-forward"]}
              className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full border border-border bg-surface-subtle hover:bg-surface-subtle-hover text-muted-foreground hover:text-foreground transition-[transform,background-color,color] duration-150 active:scale-95 shrink-0"
            >
              <TrendingUp className="w-3 h-3 stroke-2" aria-hidden="true" />
              <span>趨勢</span>
            </Link>
          </div>

          {/* 第二行：核心大數字與百分比 (接入 Spring 彈簧滾動) */}
          <div className="flex items-baseline gap-2">
            <div className="flex items-baseline gap-1">
              <SpringNumber
                value={currentCalories}
                className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground font-mono tabular-nums"
              />
              <span className="text-xs text-muted-foreground">kcal</span>
            </div>
            <span className="text-xs font-mono font-medium text-muted-foreground tabular-nums">
              ({percentage}%)
            </span>
          </div>

          {/* 第三行：蛋白質微儀表膠囊 (固定標題列高度 h-5，達標圖示出現不造成抖動) */}
          <div className="flex flex-col gap-1.5 pt-1 border-t border-border/70">
            <div className="flex items-center justify-between text-xs h-5">
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <span>蛋白質</span>
                <span className="font-semibold text-foreground font-mono tabular-nums">
                  <SpringNumber value={currentProtein} decimals={1} />g
                </span>
                {isProteinReached && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" aria-hidden="true" />
                )}
              </div>
              {targetProteinRange && targetProteinRange.min > 0 && (
                <span className="text-[11px] text-muted-foreground font-mono tabular-nums">
                  目標 {targetProteinRange.min}g
                </span>
              )}
            </div>

            {/* 蛋白質細緻微膠囊進度條 (GPU scaleX 彈性展開，不觸發 Layout Reflow) */}
            {targetProteinRange && targetProteinRange.min > 0 && (
              <div className="h-1.5 w-full bg-surface-subtle rounded-full overflow-hidden">
                <motion.div
                  initial={false}
                  animate={{ transform: `scaleX(${proteinPercentage / 100})` }}
                  transition={{ type: "spring", stiffness: 70, damping: 20 }}
                  className={`h-full w-full origin-left rounded-full ${
                    isProteinReached ? "bg-success-fill" : "bg-foreground/75"
                  }`}
                />
              </div>
            )}
          </div>

          {/* 第四行：目標熱量快捷編輯 (高度嚴格鎖定 h-8，切換編輯態 0px 垂直抖動) */}
          <div className="flex items-center justify-between text-xs text-muted-foreground h-8">
            {isEditing ? (
              <form onSubmit={handleSaveTarget} className="flex items-center gap-1.5 w-full h-full">
                <input
                  type="number"
                  inputMode="numeric"
                  aria-label="每日目標熱量 (kcal)"
                  value={editValue}
                  onChange={handleEditChange}
                  min="500"
                  max="10000"
                  step="50"
                  required
                  autoFocus
                  className="h-7 w-20 bg-surface border border-input-border text-foreground rounded-full px-2.5 py-0 text-xs leading-none text-right font-mono tabular-nums focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                />
                <span className="text-xs font-mono shrink-0">kcal</span>
                <button
                  type="submit"
                  className="h-7 inline-flex items-center text-foreground hover:underline text-xs font-semibold px-1 shrink-0"
                >
                  儲存
                </button>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="h-7 inline-flex items-center text-muted-foreground hover:underline text-xs px-1 shrink-0"
                >
                  取消
                </button>
              </form>
            ) : (
              <div className="flex items-center justify-between gap-2 w-full h-full">
                <button
                  type="button"
                  onClick={handleStartEdit}
                  title="點擊修改每日目標熱量"
                  className="h-full hover:text-foreground transition-colors inline-flex items-center gap-1 text-xs group min-w-0"
                >
                  <span className="font-mono tabular-nums truncate">
                    {isRefeedDay ? `⭐ 重置目標: ${targetCalories} kcal` : `每日目標: ${targetCalories} kcal`}
                  </span>
                  <span className="text-[11px] text-accent underline underline-offset-2 group-hover:opacity-80 shrink-0">
                    修改
                  </span>
                </button>
                {!hasProfile && onOpenTdee && (
                  <button
                    type="button"
                    onClick={onOpenTdee}
                    className="h-full inline-flex items-center text-[11px] font-medium text-accent hover:underline underline-offset-2 shrink-0"
                  >
                    試算 TDEE
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
