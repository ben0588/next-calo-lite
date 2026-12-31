"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Calculator,
  Flame,
  Scale,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import { useCalo } from "@/components/providers/calo-provider";
import {
  Gender,
  UserProfile,
  ACTIVITY_OPTIONS,
  calculateTdee,
} from "@/lib/tdee";

/**
 * 獨立 /tdee/ 頁面互動計算機元件
 * 直接複用 lib/tdee 演算法與 CaloProvider，一鍵套用目標後自動同步本機與雲端並導回首頁開始記錄
 */
export function TdeePageClient() {
  const router = useRouter();
  const { userProfile, updateTargetCalories, saveUserProfile } = useCalo();

  const [gender, setGender] = useState<Gender>(userProfile?.gender || "male");
  const [age, setAge] = useState<string>(
    userProfile?.age ? userProfile.age.toString() : "28"
  );
  const [height, setHeight] = useState<string>(
    userProfile?.height ? userProfile.height.toString() : "175"
  );
  const [weight, setWeight] = useState<string>(
    userProfile?.weight ? userProfile.weight.toString() : "70"
  );
  const [activityLevel, setActivityLevel] = useState<number>(
    userProfile?.activityLevel || 1.375
  );
  const [appliedLabel, setAppliedLabel] = useState<string | null>(null);

  // 若 IndexedDB 非同步載入既有個人檔案，於渲染期平滑同步（遵循 React 19 純函式規範）
  const [prevProfile, setPrevProfile] = useState<UserProfile | null>(userProfile);
  if (userProfile !== prevProfile) {
    setPrevProfile(userProfile);
    if (userProfile) {
      setGender(userProfile.gender);
      setAge(userProfile.age.toString());
      setHeight(userProfile.height.toString());
      setWeight(userProfile.weight.toString());
      setActivityLevel(userProfile.activityLevel);
    }
  }

  const currentProfile: UserProfile = {
    gender,
    age: parseInt(age, 10),
    height: parseFloat(height),
    weight: parseFloat(weight),
    activityLevel,
  };

  const calcResult = calculateTdee(currentProfile);

  async function handleApply(targetValue: number, label: string) {
    if (!calcResult) return;
    await Promise.all([
      updateTargetCalories(targetValue),
      saveUserProfile(currentProfile),
    ]);
    setAppliedLabel(`已套用「${label}」${targetValue} kcal，正前往首頁…`);
    setTimeout(() => {
      router.push("/", { transitionTypes: ["nav-back"] });
    }, 650);
  }

  return (
    <section
      aria-label="TDEE 與 BMR 互動計算機"
      className="backdrop-blur-2xl bg-card border border-border rounded-3xl p-4 sm:p-5 shadow-[0_8px_30px_rgba(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.35)] flex flex-col gap-3.5"
    >
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-border/70">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-surface-subtle border border-border flex items-center justify-center text-foreground shrink-0">
            <Calculator className="w-4 h-4 stroke-[1.9]" aria-hidden="true" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-foreground">
              即時熱量與蛋白質試算
            </span>
            <span className="text-[11px] text-muted-foreground">
              Mifflin-St Jeor 國際公式 · 本機運算免登入
            </span>
          </div>
        </div>
      </div>

      {/* 性別切換 */}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-foreground/85 px-0.5">性別</span>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="性別">
          <button
            type="button"
            role="radio"
            aria-checked={gender === "male"}
            onClick={() => setGender("male")}
            className={`h-9 px-3 rounded-full text-xs font-semibold border transition-[transform,background-color,color,border-color] duration-150 active:scale-[0.98] shadow-xs ${
              gender === "male"
                ? "bg-primary text-primary-foreground border-transparent"
                : "bg-surface text-foreground border-border hover:bg-surface-subtle"
            }`}
          >
            男 (Male)
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={gender === "female"}
            onClick={() => setGender("female")}
            className={`h-9 px-3 rounded-full text-xs font-semibold border transition-[transform,background-color,color,border-color] duration-150 active:scale-[0.98] shadow-xs ${
              gender === "female"
                ? "bg-primary text-primary-foreground border-transparent"
                : "bg-surface text-foreground border-border hover:bg-surface-subtle"
            }`}
          >
            女 (Female)
          </button>
        </div>
      </div>

      {/* 年齡 / 身高 / 體重 */}
      <div className="grid grid-cols-3 gap-2">
        <div className="flex flex-col gap-1">
          <label htmlFor="page-tdee-age" className="text-xs font-semibold text-foreground/85 px-0.5">
            年齡 (歲)
          </label>
          <input
            id="page-tdee-age"
            type="number"
            inputMode="numeric"
            value={age}
            onChange={(e) => setAge(e.target.value)}
            min="10"
            max="120"
            className="h-9 w-full bg-surface border border-input-border/75 text-foreground rounded-xl px-2.5 py-0 text-xs font-mono tabular-nums shadow-xs focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 transition-[border-color,box-shadow] duration-150"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="page-tdee-height" className="text-xs font-semibold text-foreground/85 px-0.5">
            身高 (cm)
          </label>
          <input
            id="page-tdee-height"
            type="number"
            inputMode="decimal"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
            min="50"
            max="250"
            step="0.1"
            className="h-9 w-full bg-surface border border-input-border/75 text-foreground rounded-xl px-2.5 py-0 text-xs font-mono tabular-nums shadow-xs focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 transition-[border-color,box-shadow] duration-150"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="page-tdee-weight" className="text-xs font-semibold text-foreground/85 px-0.5">
            體重 (kg)
          </label>
          <input
            id="page-tdee-weight"
            type="number"
            inputMode="decimal"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            min="20"
            max="300"
            step="0.1"
            className="h-9 w-full bg-surface border border-input-border/75 text-foreground rounded-xl px-2.5 py-0 text-xs font-mono tabular-nums shadow-xs focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 transition-[border-color,box-shadow] duration-150"
          />
        </div>
      </div>

      {/* 活動量係數 */}
      <div className="flex flex-col gap-1">
        <label htmlFor="page-tdee-activity" className="text-xs font-semibold text-foreground/85 px-0.5">
          每週活動強度 (PAL)
        </label>
        <select
          id="page-tdee-activity"
          value={activityLevel}
          onChange={(e) => setActivityLevel(parseFloat(e.target.value))}
          className="h-9.5 w-full bg-surface border border-input-border/75 text-foreground rounded-xl px-3 text-xs shadow-xs focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 transition-[border-color,box-shadow] duration-150"
        >
          {ACTIVITY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}（{opt.description}）×{opt.value}
            </option>
          ))}
        </select>
      </div>

      {/* 即時計算結果區塊（固定 min-h 防止輸入清空白時整頁抖動） */}
      <div className="min-h-40 flex flex-col justify-between gap-3 pt-1">
        {calcResult ? (
          <>
            {/* 三項核心指標卡 */}
            <div className="bg-surface border border-border rounded-2xl p-3 grid grid-cols-3 gap-2 shadow-xs">
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] text-muted-foreground">基礎代謝 BMR</span>
                <span className="text-base font-bold text-foreground font-mono tabular-nums leading-tight">
                  {calcResult.bmr}
                </span>
                <span className="text-[10px] text-muted-foreground font-mono">kcal/日</span>
              </div>

              <div className="flex flex-col gap-0.5 border-x border-border/70 px-2">
                <span className="text-[11px] text-muted-foreground">總消耗 TDEE</span>
                <span className="text-base font-bold text-foreground font-mono tabular-nums leading-tight">
                  {calcResult.tdee}
                </span>
                <span className="text-[10px] text-muted-foreground font-mono">kcal/日</span>
              </div>

              <div className="flex flex-col gap-0.5 pl-1">
                <span className="text-[11px] text-muted-foreground">建議蛋白質</span>
                <span className="text-base font-bold text-success font-mono tabular-nums leading-tight">
                  {calcResult.proteinRange.min}~{calcResult.proteinRange.max}
                </span>
                <span className="text-[10px] text-muted-foreground font-mono">g/日</span>
              </div>
            </div>

            {/* 雙目標一鍵套用按鈕 */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleApply(calcResult.fatLossCalories, "高效減脂")}
                className="bg-surface hover:bg-surface-subtle border border-border hover:border-foreground/30 rounded-2xl p-3 text-left flex flex-col justify-between gap-2 transition-[transform,background-color,border-color] duration-150 active:scale-[0.98] shadow-xs group cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <Flame className="w-3.5 h-3.5 text-danger stroke-2 shrink-0" aria-hidden="true" />
                  <span>高效減脂 (-20%)</span>
                </div>
                <div className="flex items-baseline justify-between gap-1">
                  <div className="flex items-baseline gap-1">
                    <span className="text-lg font-bold text-foreground font-mono tabular-nums">
                      {calcResult.fatLossCalories}
                    </span>
                    <span className="text-[11px] text-muted-foreground font-mono">kcal</span>
                  </div>
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-accent group-hover:underline">
                    套用
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleApply(calcResult.maintenanceCalories, "維持體重")}
                className="bg-surface hover:bg-surface-subtle border border-border hover:border-foreground/30 rounded-2xl p-3 text-left flex flex-col justify-between gap-2 transition-[transform,background-color,border-color] duration-150 active:scale-[0.98] shadow-xs group cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <Scale className="w-3.5 h-3.5 text-success stroke-2 shrink-0" aria-hidden="true" />
                  <span>維持體重</span>
                </div>
                <div className="flex items-baseline justify-between gap-1">
                  <div className="flex items-baseline gap-1">
                    <span className="text-lg font-bold text-foreground font-mono tabular-nums">
                      {calcResult.maintenanceCalories}
                    </span>
                    <span className="text-[11px] text-muted-foreground font-mono">kcal</span>
                  </div>
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-accent group-hover:underline">
                    套用
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </span>
                </div>
              </button>
            </div>
          </>
        ) : (
          <div className="flex-1 rounded-2xl bg-muted/40 border border-border/70 p-4 flex items-center justify-center text-center">
            <p className="text-xs text-muted-foreground">
              請輸入有效範圍內的年齡（10–120 歲）、身高（50–250 cm）與體重（20–300 kg）以即時計算。
            </p>
          </div>
        )}
      </div>

      {/* 套用成功即時回饋 */}
      <div role="status" aria-live="polite" className="min-h-5 flex items-center justify-center">
        {appliedLabel ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success animate-fade-in">
            <CheckCircle2 className="w-3.5 h-3.5 stroke-2 shrink-0" aria-hidden="true" />
            <span>{appliedLabel}</span>
          </span>
        ) : (
          <p className="text-[11px] text-muted-foreground text-center">
            點擊上方方案立即套用至首頁每日熱量圓環 ·{" "}
            <Link href="/terms" className="text-accent hover:underline underline-offset-2 inline-flex items-center gap-0.5">
              <span>非醫療診斷說明</span>
              <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
