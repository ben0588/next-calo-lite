"use client";

import { useState } from "react";
import Link from "next/link";
import { TrendingUp, Star } from "lucide-react";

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

  // 目標熱量行內編輯開關與輸入緩衝值
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(targetCalories.toString());

  // 計算進度百分比（進度條視覺上限為 100%）
  function calculatePercentage(current: number, target: number): number {
    if (target <= 0) {
      return 0;
    }
    const ratio = Math.round((current / target) * 100);
    return Math.min(Math.max(ratio, 0), 100);
  }

  // 判斷是否超出每日目標
  function checkIsOver(current: number, target: number): boolean {
    return current > target;
  }

  // 開啟目標熱量行內編輯
  function handleStartEdit() {
    setEditValue(targetCalories.toString());
    setIsEditing(true);
  }

  // 放棄編輯並重置緩衝值
  function handleCancelEdit() {
    setIsEditing(false);
    setEditValue(targetCalories.toString());
  }

  // 目標熱量輸入綁定
  function handleEditChange(e: React.ChangeEvent<HTMLInputElement>) {
    setEditValue(e.target.value);
  }

  // 保存新目標熱量：執行數值檢驗並觸發外部更新 (使用 React 19 SubmitEvent)
  function handleSaveTarget(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault(); // 阻止表單跳頁

    // 解析為十進位整數
    const parsed = parseInt(editValue, 10);

    // 邊界檢查：不可為 NaN 且落在合理的健康範圍 (500 ~ 10000 kcal)
    if (isNaN(parsed) || parsed < 500 || parsed > 10000) {
      return;
    }

    // 觸發外部狀態持久化並關閉編輯模式
    onUpdateTarget(parsed);
    setIsEditing(false);
  }

  const isOver = checkIsOver(currentCalories, targetCalories);
  const percentage = calculatePercentage(currentCalories, targetCalories);
  const diffCalories = Math.abs(targetCalories - currentCalories);

  return (
    <section className="bg-card border border-border rounded-xl p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col gap-3">
      {/* 代謝重置日專屬金色 ⭐ 橫幅 */}
      {isRefeedDay && (
        <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 text-xs">
          <div className="flex items-center gap-1.5">
            <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500 shrink-0" />
            <span className="font-semibold">今日為代謝重置日 (Refeed Day)</span>
          </div>
          <span className="text-[10px] text-amber-600/90 dark:text-amber-400 font-medium">
            {tdeeAnchored ? "對齊 TDEE 維持熱量 · 不囤脂" : "策略性充能 · 補充肝醣"}
          </span>
        </div>
      )}

      {/* 頂部數據列：已攝取熱量、7日趨勢按鈕與剩餘/超標標籤 */}
      <div className="flex items-end justify-between gap-2">
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              今日已攝取
            </span>
            <Link
              href="/trend"
              className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full border border-border/80 bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors active:scale-95"
            >
              <TrendingUp className="w-3 h-3 stroke-[1.8]" />
              <span>7 日趨勢</span>
            </Link>
          </div>
          <div className="flex items-baseline gap-2 flex-wrap">
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-semibold tracking-tight text-foreground">
                {currentCalories}
              </span>
              <span className="text-xs text-muted-foreground">kcal</span>
            </div>

            <div className="flex items-baseline gap-1 text-xs text-muted-foreground pb-0.5">
              <span className="text-border">·</span>
              <span>蛋白</span>
              <span className="font-semibold text-foreground font-mono">
                {Math.round(currentProtein * 10) / 10}g
              </span>
              {targetProteinRange && targetProteinRange.min > 0 && (
                <span className="text-[10px] text-muted-foreground">
                  ({targetProteinRange.min}~{targetProteinRange.max}g)
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 剩餘或超標動態提示 */}
        <div className="text-right shrink-0">
          <span className="text-xs font-medium text-muted-foreground block">
            {isOver ? "超標額度" : "剩餘額度"}
          </span>
          <span
            className={`text-sm font-semibold ${
              isOver ? "text-danger" : "text-success"
            }`}
          >
            {isOver ? `+${diffCalories}` : diffCalories} kcal
          </span>
        </div>
      </div>

      {/* 可視化進度條 */}
      <div className="flex flex-col gap-1.5">
        <div
          role="progressbar"
          aria-valuenow={currentCalories}
          aria-valuemin={0}
          aria-valuemax={targetCalories}
          aria-label="今日熱量攝取進度"
          className="h-3 w-full bg-muted rounded-full overflow-hidden p-0.5"
        >
          <div
            style={{ width: `${percentage}%` }}
            className={`h-full rounded-full transition-all duration-300 ease-out ${
              isOver ? "bg-danger" : "bg-success"
            }`}
          />
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>進度 {percentage}%</span>

          {/* 目標熱量設定區域（支援點擊切換行內編輯） */}
          {isEditing ? (
            <form onSubmit={handleSaveTarget} className="flex items-center gap-1.5 shrink-0">
              <input
                type="number"
                value={editValue}
                onChange={handleEditChange}
                min="500"
                max="10000"
                step="50"
                required
                autoFocus
                className="w-20 bg-muted border border-border text-foreground rounded-md px-1.5 py-0.5 text-xs text-right focus:outline-none focus:ring-1 focus:ring-primary/50"
              />
              <span className="text-xs">kcal</span>
              <button
                type="submit"
                className="text-primary hover:underline text-xs font-medium px-1"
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
              title="點擊修改每日目標"
              className="hover:text-foreground transition inline-flex items-center gap-1 group shrink-0"
            >
              <span>{isRefeedDay ? `⭐ 重置目標: ${targetCalories} kcal` : `目標: ${targetCalories} kcal`}</span>
              <span className="text-[10px] text-primary underline group-hover:opacity-80">
                修改
              </span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
