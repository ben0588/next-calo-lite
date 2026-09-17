"use client";

import { Sparkles, Info, Flame, CheckCircle2, TrendingUp } from "lucide-react";

interface TrendSummaryCardProps {
  activeDaysCount: number;
  totalDiff: number;
  avgCalories: number;
  onTrackDaysCount: number;
  avgProtein?: number;
  targetProteinRange?: { min: number; max: number } | null;
  periodTitle?: string;
  mode?: "week" | "month" | "year";
}

export function TrendSummaryCard(props: TrendSummaryCardProps) {
  const {
    activeDaysCount,
    totalDiff,
    avgCalories,
    onTrackDaysCount,
    avgProtein,
    targetProteinRange,
    periodTitle = "當期動態成果",
    mode = "week",
  } = props;

  // 1. 冷啟動狀態：無任何飲食紀錄 (0 天)
  if (activeDaysCount === 0) {
    return (
      <section className="bg-card border border-border rounded-xl p-3.5 flex flex-col gap-2 shadow-[0_1px_2px_rgba(0,0,0,0.03)] shrink-0">
        <div className="flex items-center gap-1.5 text-foreground">
          <Info className="w-3.5 h-3.5 stroke-[1.8] text-muted-foreground" />
          <h2 className="text-xs font-semibold">{periodTitle}</h2>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          此週期內尚無飲食紀錄。請至首頁記錄飲食與熱量，隨時掌握身體代謝走勢！
        </p>
      </section>
    );
  }

  // 2. 起步階段：記錄 1 ~ 2 天
  if (activeDaysCount < 3) {
    return (
      <section className="bg-card border border-border rounded-xl p-3.5 flex flex-col gap-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 stroke-[1.8] text-primary" />
            <h2 className="text-xs font-semibold text-foreground">
              {periodTitle} (起步中)
            </h2>
          </div>
          <span className="text-[11px] font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-full font-mono">
            已記錄 {activeDaysCount} 天
          </span>
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed">
          起步節奏非常棒！持續記錄滿 3 天，即可解鎖「體脂代謝推估」與完整動態總結。
        </p>

        {/* 輕量 3 欄指標 (統一 2 行基線齊平) */}
        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border/60 text-xs">
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] text-muted-foreground">日均熱量</span>
            <span className="font-semibold text-foreground font-mono">
              {avgCalories} <span className="text-[10px] font-normal text-muted-foreground">kcal</span>
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] text-muted-foreground">達標天數</span>
            <span className="font-semibold text-success font-mono">
              {onTrackDaysCount}/{activeDaysCount} <span className="text-[10px] font-normal text-muted-foreground">天</span>
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <span>日均蛋白</span>
              {targetProteinRange && targetProteinRange.min > 0 && (
                <span className="text-[10px] text-muted-foreground/80 font-normal truncate">
                  ({targetProteinRange.min}~{targetProteinRange.max}g)
                </span>
              )}
            </div>
            <span className="font-semibold text-foreground font-mono">
              {avgProtein && avgProtein > 0 ? `${avgProtein} g` : "-"}
            </span>
          </div>
        </div>
      </section>
    );
  }

  // 3. 完整分析階段：記錄 3 天以上 (Cal.com 現代指標排版：大字電壓 + 呼吸感減法)
  const isDeficit = totalDiff < 0; // 赤字（吃比目標少）
  const isSurplus = totalDiff > 0; // 盈餘（吃比目標多）
  const absDiff = Math.abs(totalDiff);
  const avgSurplus = isSurplus && activeDaysCount > 0 ? Math.round(absDiff / activeDaysCount) : 0;

  // 體脂代謝計算：每 7700 kcal 約等於 1kg 體脂 (四捨五入兩位小數)
  const rawFatLossKg = isDeficit ? absDiff / 7700 : 0;
  const fatLossKgDisplay =
    rawFatLossKg > 0 && rawFatLossKg < 0.01
      ? "< 0.01"
      : rawFatLossKg.toFixed(2);

  return (
    <section className="bg-card border border-border rounded-xl p-3.5 flex flex-col gap-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] shrink-0">
      {/* 頂部標籤與記錄日徽章 */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {isDeficit ? (
            <Sparkles className="w-3.5 h-3.5 stroke-[1.8] text-success" />
          ) : isSurplus ? (
            <TrendingUp className="w-3.5 h-3.5 stroke-[1.8] text-danger" />
          ) : (
            <Flame className="w-3.5 h-3.5 stroke-[1.8] text-primary" />
          )}
          <h2 className="text-xs font-semibold text-foreground">
            {periodTitle}
          </h2>
        </div>

        <span className="text-[11px] font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-full font-mono">
          統計 {activeDaysCount} 個記錄日
        </span>
      </div>

      {/* Hero 核心數據區 (Cal.com 大字體排印 + 成果徽章) */}
      <div className="flex flex-col gap-1">
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-1.5">
            <span
              className={`text-2xl font-semibold tracking-tight font-mono ${
                isDeficit
                  ? "text-success"
                  : isSurplus
                  ? "text-danger"
                  : "text-foreground"
              }`}
            >
              {isDeficit ? `-${absDiff}` : isSurplus ? `+${absDiff}` : "±0"}
            </span>
            <span className="text-xs text-muted-foreground font-mono">
              kcal {isDeficit ? "缺口" : isSurplus ? "盈餘" : "持平"}
            </span>
          </div>

          {/* 成果膠囊 */}
          {isDeficit && (
            <span className="inline-flex items-center text-xs font-semibold text-success bg-success/10 px-2 py-0.5 rounded-full font-mono">
              ≈ 代謝 {fatLossKgDisplay} kg 體脂
            </span>
          )}
        </div>

        {/* 輕量單行心理回饋文案 (行為營養學雙階梯回饋，杜絕挫敗自責) */}
        <p className="text-xs text-muted-foreground leading-normal">
          {isDeficit ? (
            <>
              相當於代謝約 <span className="font-semibold text-foreground font-mono">{fatLossKgDisplay} kg</span> 體脂，減脂節奏維持得非常優秀！
            </>
          ) : isSurplus ? (
            avgSurplus <= 300
              ? "整體波動幅度不大，多數能隨日常活動自然平衡，未來幾天正常吃即可！"
              : "這段時間餐點較豐盛！未來幾餐優先補充原型蛋白質與高纖蔬菜，避免極端節食，節奏很快就能平穩拉回！"
          ) : (
            "攝取量與目標熱量完美吻合，是維持代謝平衡的理想狀態！"
          )}
        </p>
      </div>

      {/* 3 欄數據指標列 (統一 2 行嚴格對齊，蛋白質建議直接置於標籤後方) */}
      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border/60 text-xs">
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] text-muted-foreground">日均熱量</span>
          <span className="font-semibold text-foreground font-mono">
            {avgCalories} <span className="text-[10px] font-normal text-muted-foreground">kcal</span>
          </span>
        </div>

        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] text-muted-foreground">
            {mode === "year" ? "年度達標率" : "達標天數"}
          </span>
          <span className="font-semibold text-success font-mono">
            {onTrackDaysCount}/{activeDaysCount}{" "}
            <span className="text-[10px] font-normal text-muted-foreground">
              {mode === "year" && activeDaysCount > 0
                ? `天 (${Math.round((onTrackDaysCount / activeDaysCount) * 100)}%)`
                : "天"}
            </span>
          </span>
        </div>

        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <span>日均蛋白</span>
            {targetProteinRange && targetProteinRange.min > 0 && (
              <span className="text-[10px] text-muted-foreground/80 font-normal truncate">
                ({targetProteinRange.min}~{targetProteinRange.max}g)
              </span>
            )}
          </div>
          <span className="font-semibold text-foreground font-mono">
            {avgProtein && avgProtein > 0 ? `${avgProtein} g` : "-"}
          </span>
        </div>
      </div>
    </section>
  );
}
