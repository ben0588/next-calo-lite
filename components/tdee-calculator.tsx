"use client";

import { useState } from "react";
import {
  Calculator,
  Flame,
  Scale,
  ExternalLink,
  Info,
} from "lucide-react";
import {
  Gender,
  UserProfile,
  ACTIVITY_OPTIONS,
  calculateTdee,
} from "@/lib/tdee";
import { Accordion } from "@/components/ui/accordion";

interface TdeeCalculatorProps {
  initialProfile: UserProfile | null;
  onApplyTarget: (targetCalories: number, profile: UserProfile) => void;
  isOpen?: boolean;
  onToggle?: () => void;
}

export function TdeeCalculator(props: TdeeCalculatorProps) {
  const { initialProfile, onApplyTarget, isOpen, onToggle } = props;

  // 表單狀態
  const [gender, setGender] = useState<Gender>(initialProfile?.gender || "male");
  const [age, setAge] = useState<string>(initialProfile?.age ? initialProfile.age.toString() : "");
  const [height, setHeight] = useState<string>(
    initialProfile?.height ? initialProfile.height.toString() : ""
  );
  const [weight, setWeight] = useState<string>(
    initialProfile?.weight ? initialProfile.weight.toString() : ""
  );
  const [activityLevel, setActivityLevel] = useState<number>(
    initialProfile?.activityLevel || 1.2
  );

  // 同步來自 Provider 的 initialProfile（Render 階段比對並更新，消除 Effect Cascading Renders）
  const [prevInitialProfile, setPrevInitialProfile] = useState<UserProfile | null>(initialProfile);
  if (initialProfile !== prevInitialProfile) {
    setPrevInitialProfile(initialProfile);
    if (initialProfile) {
      setGender(initialProfile.gender);
      setAge(initialProfile.age.toString());
      setHeight(initialProfile.height.toString());
      setWeight(initialProfile.weight.toString());
      setActivityLevel(initialProfile.activityLevel);
    }
  }

  function handleGenderChange(nextGender: Gender) {
    setGender(nextGender);
  }

  function handleAgeChange(e: React.ChangeEvent<HTMLInputElement>) {
    setAge(e.target.value);
  }

  function handleHeightChange(e: React.ChangeEvent<HTMLInputElement>) {
    setHeight(e.target.value);
  }

  function handleWeightChange(e: React.ChangeEvent<HTMLInputElement>) {
    setWeight(e.target.value);
  }

  function handleActivityChange(e: React.ChangeEvent<HTMLSelectElement>) {
    setActivityLevel(parseFloat(e.target.value));
  }

  // 嘗試組合 Profile 並即時計算
  const parsedAge = parseInt(age, 10);
  const parsedHeight = parseFloat(height);
  const parsedWeight = parseFloat(weight);

  const currentProfile: UserProfile = {
    gender,
    age: parsedAge,
    height: parsedHeight,
    weight: parsedWeight,
    activityLevel,
  };

  const calcResult = calculateTdee(currentProfile);

  // 一鍵套用所選目標熱量
  function handleSelectTarget(targetValue: number) {
    if (calcResult) {
      onApplyTarget(targetValue, currentProfile);
    }
  }

  return (
    <Accordion
      title="目標熱量科學試算 (TDEE / BMR)"
      description="依據 Mifflin-St Jeor 公式推估代謝與赤字"
      icon={<Calculator className="w-4 h-4 stroke-[1.8]" />}
      isOpen={isOpen}
      onToggle={onToggle}
      defaultOpen={true}
    >
      <div className="flex flex-col gap-3">
        {/* 性別選擇微型膠囊 */}
        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-medium text-muted-foreground">
            性別
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleGenderChange("male")}
              className={`py-1 px-3 rounded-lg text-xs font-medium border transition-all active:scale-95 ${
                gender === "male"
                  ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                  : "bg-muted text-card-foreground border-border hover:bg-muted/80"
              }`}
            >
              男 (Male)
            </button>
            <button
              type="button"
              onClick={() => handleGenderChange("female")}
              className={`py-1 px-3 rounded-lg text-xs font-medium border transition-all active:scale-95 ${
                gender === "female"
                  ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                  : "bg-muted text-card-foreground border-border hover:bg-muted/80"
              }`}
            >
              女 (Female)
            </button>
          </div>
        </div>

        {/* 年齡 / 身高 / 體重 三欄緊湊輸入框 */}
        <div className="grid grid-cols-3 gap-2">
          <div className="flex flex-col gap-1">
            <label htmlFor="tdee-age" className="text-[11px] font-medium text-muted-foreground">
              年齡 (歲)
            </label>
            <input
              id="tdee-age"
              type="number"
              value={age}
              onChange={handleAgeChange}
              placeholder="28"
              min="10"
              max="120"
              className="w-full bg-muted border border-border text-foreground rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-primary transition"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="tdee-height" className="text-[11px] font-medium text-muted-foreground">
              身高 (cm)
            </label>
            <input
              id="tdee-height"
              type="number"
              value={height}
              onChange={handleHeightChange}
              placeholder="175"
              min="50"
              max="250"
              step="0.5"
              className="w-full bg-muted border border-border text-foreground rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-primary transition"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="tdee-weight" className="text-[11px] font-medium text-muted-foreground">
              體重 (kg)
            </label>
            <input
              id="tdee-weight"
              type="number"
              value={weight}
              onChange={handleWeightChange}
              placeholder="70"
              min="20"
              max="300"
              step="0.1"
              className="w-full bg-muted border border-border text-foreground rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-primary transition"
            />
          </div>
        </div>

        {/* 日常活動強度下拉選單 */}
        <div className="flex flex-col gap-1">
          <label htmlFor="tdee-activity" className="text-[11px] font-medium text-muted-foreground">
            日常活動強度 (PAL)
          </label>
          <select
            id="tdee-activity"
            value={activityLevel}
            onChange={handleActivityChange}
            className="w-full bg-muted border border-border text-foreground rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary transition"
          >
            {ACTIVITY_OPTIONS.map(function renderOption(opt) {
              return (
                <option key={opt.value} value={opt.value}>
                  {opt.label} ({opt.description})
                </option>
              );
            })}
          </select>
        </div>

        {/* 計算結果區塊 */}
        {calcResult ? (
          <div className="flex flex-col gap-2.5 pt-1">
            {/* 基礎指標數值小列 */}
            <div className="bg-muted/40 border border-border rounded-lg p-2.5 flex items-center justify-between text-xs">
              <div className="flex flex-col">
                <span className="text-[10px] text-muted-foreground">基礎代謝 (BMR)</span>
                <span className="font-semibold text-foreground">
                  {calcResult.bmr} <span className="text-[10px] font-normal text-muted-foreground">kcal</span>
                </span>
              </div>

              <div className="h-6 w-px bg-border" />

              <div className="flex flex-col">
                <span className="text-[10px] text-muted-foreground">總消耗 (TDEE)</span>
                <span className="font-semibold text-foreground">
                  {calcResult.tdee} <span className="text-[10px] font-normal text-muted-foreground">kcal</span>
                </span>
              </div>

              <div className="h-6 w-px bg-border" />

              <div className="flex flex-col">
                <span className="text-[10px] text-muted-foreground">建議蛋白質</span>
                <span className="font-semibold text-foreground">
                  {calcResult.proteinRange.min}~{calcResult.proteinRange.max}{" "}
                  <span className="text-[10px] font-normal text-muted-foreground">g/日</span>
                </span>
              </div>
            </div>

            {/* 雙模式套用目標按鈕卡片 (方案 1) */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleSelectTarget(calcResult.fatLossCalories)}
                className="bg-card hover:bg-muted/60 border border-border hover:border-foreground/30 rounded-xl p-2.5 text-left flex flex-col gap-1 transition-all active:scale-[0.98] group shadow-2xs"
              >
                <div className="flex items-center gap-1 text-[11px] font-semibold text-foreground">
                  <Flame className="w-3.5 h-3.5 text-danger stroke-[2]" />
                  <span>溫和減脂 (-15%)</span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-base font-bold text-foreground group-hover:text-primary transition-colors">
                    {calcResult.fatLossCalories}
                  </span>
                  <span className="text-[10px] text-muted-foreground">kcal/日</span>
                </div>
                <span className="text-[10px] text-primary font-medium">
                  點擊套用目標 →
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectTarget(calcResult.maintenanceCalories)}
                className="bg-card hover:bg-muted/60 border border-border hover:border-foreground/30 rounded-xl p-2.5 text-left flex flex-col gap-1 transition-all active:scale-[0.98] group shadow-2xs"
              >
                <div className="flex items-center gap-1 text-[11px] font-semibold text-foreground">
                  <Scale className="w-3.5 h-3.5 text-success stroke-[2]" />
                  <span>維持體重 (平衡)</span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-base font-bold text-foreground group-hover:text-primary transition-colors">
                    {calcResult.maintenanceCalories}
                  </span>
                  <span className="text-[10px] text-muted-foreground">kcal/日</span>
                </div>
                <span className="text-[10px] text-primary font-medium">
                  點擊套用目標 →
                </span>
              </button>
            </div>

            {/* 精簡不換行提示文字 */}
            <div className="flex items-center gap-1.5 px-0.5 text-[11px] text-muted-foreground overflow-hidden">
              <Info className="w-3.5 h-3.5 stroke-[1.8] text-primary shrink-0" />
              <span className="truncate whitespace-nowrap">
                點選直接套用目標，亦可於首頁隨時微調
              </span>
            </div>
          </div>
        ) : (
          <div className="p-2.5 bg-muted/20 border border-border/60 rounded-lg text-center">
            <p className="text-xs text-muted-foreground">
              輸入完整參數，即時試算代謝與蛋白質。
            </p>
          </div>
        )}

        {/* 科學出處：3 欄等寬三聯膠囊，常駐顯示且 100% 同行不折行不裁切 */}
        <div className="pt-2 border-t border-border/70 flex flex-col gap-1">
          <span className="text-[10px] font-medium text-muted-foreground">
            醫學與公衛標準出處：
          </span>
          <div className="grid grid-cols-3 gap-1.5 text-[10px]">
            <a
              href="https://pubmed.ncbi.nlm.nih.gov/2305711/"
              target="_blank"
              rel="noopener noreferrer"
              title="Mifflin MD, St Jeor ST (1990) BMR 公式 (NCBI PubMed)"
              className="inline-flex items-center justify-center gap-1 px-1 py-1 rounded-md border border-border bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground transition active:scale-95 text-center font-medium"
            >
              <span className="truncate">BMR 公式</span>
              <ExternalLink className="w-2.5 h-2.5 stroke-[1.8] shrink-0" />
            </a>
            <a
              href="https://www.ncbi.nlm.nih.gov/books/NBK231163/"
              target="_blank"
              rel="noopener noreferrer"
              title="WHO/FAO/UNU 身體活動強度係數 (PAL) 標準"
              className="inline-flex items-center justify-center gap-1 px-1 py-1 rounded-md border border-border bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground transition active:scale-95 text-center font-medium"
            >
              <span className="truncate">PAL 係數</span>
              <ExternalLink className="w-2.5 h-2.5 stroke-[1.8] shrink-0" />
            </a>
            <a
              href="https://www.hpa.gov.tw/Pages/Detail.aspx?nodeid=4248&pid=12285"
              target="_blank"
              rel="noopener noreferrer"
              title="衛福部國健署《國人膳食營養素參考攝取量》蛋白質篇"
              className="inline-flex items-center justify-center gap-1 px-1 py-1 rounded-md border border-border bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground transition active:scale-95 text-center font-medium"
            >
              <span className="truncate">蛋白質DRIs</span>
              <ExternalLink className="w-2.5 h-2.5 stroke-[1.8] shrink-0" />
            </a>
          </div>
        </div>
      </div>
    </Accordion>
  );
}
