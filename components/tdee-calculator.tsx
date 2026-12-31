"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  Calculator,
  Flame,
  Scale,
  ExternalLink,
  Info,
  ShieldAlert,
  CheckCircle2,
} from "lucide-react";
import {
  Gender,
  UserProfile,
  ACTIVITY_OPTIONS,
  calculateTdee,
} from "@/lib/tdee";
import { Accordion } from "@/components/ui/accordion";

const DISCLAIMER_STORAGE_KEY = "calo_tdee_disclaimer_accepted";
const DISCLAIMER_CHANGE_EVENT = "calo_tdee_disclaimer_changed";

function subscribeDisclaimer(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener(DISCLAIMER_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(DISCLAIMER_CHANGE_EVENT, callback);
  };
}

function getDisclaimerSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(DISCLAIMER_STORAGE_KEY) === "true";
}

function getServerDisclaimerSnapshot(): boolean {
  return false;
}

const emptySubscribe = () => () => {};
function useIsMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

interface TdeeCalculatorProps {
  initialProfile: UserProfile | null;
  onApplyTarget: (targetCalories: number, profile: UserProfile) => void;
  isOpen?: boolean;
  onToggle?: () => void;
}

export function TdeeCalculator(props: TdeeCalculatorProps) {
  const { initialProfile, onApplyTarget, isOpen, onToggle } = props;

  // React 19 標準：外部儲存訂閱免責聲明狀態，杜絕 Cascading Render 與 Hydration Mismatch
  const isMounted = useIsMounted();
  const hasAcceptedDisclaimer = useSyncExternalStore(
    subscribeDisclaimer,
    getDisclaimerSnapshot,
    getServerDisclaimerSnapshot
  );

  function handleAcceptDisclaimer() {
    try {
      localStorage.setItem(DISCLAIMER_STORAGE_KEY, "true");
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event(DISCLAIMER_CHANGE_EVENT));
      }
    } catch {
      // 忽略 localStorage 寫入受阻情況
    }
  }

  // 表單狀態（無歷史存檔時依 ui-ux.md 預填標準參考值 28歲/175cm/70kg，打開即呈現即時計算結果防斷層）
  const [gender, setGender] = useState<Gender>(initialProfile?.gender || "male");
  const [age, setAge] = useState<string>(
    initialProfile?.age ? initialProfile.age.toString() : "28"
  );
  const [height, setHeight] = useState<string>(
    initialProfile?.height ? initialProfile.height.toString() : "175"
  );
  const [weight, setWeight] = useState<string>(
    initialProfile?.weight ? initialProfile.weight.toString() : "70"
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
      {!isMounted ? (
        <div className="h-32 rounded-xl bg-muted/40 animate-pulse" />
      ) : !hasAcceptedDisclaimer ? (
        /* 首次使用內嵌免責與須知卡片（精簡文案與緊湊排版，確保手機版直接可見 CTA） */
        <div className="flex flex-col gap-2 p-2.5 sm:p-3 bg-muted/30 border border-border/80 rounded-xl text-foreground">
          <div className="flex items-center gap-1.5">
            <div className="p-1 rounded-md bg-warning-fill/12 text-warning shrink-0">
              <ShieldAlert className="w-3.5 h-3.5 stroke-2" aria-hidden="true" />
            </div>
            <h4 className="text-xs font-semibold text-foreground">
              使用前須知與健康免責聲明
            </h4>
          </div>

          <div className="flex flex-col gap-1 text-[11px] text-muted-foreground leading-relaxed">
            <p>
              本功能依據 Mifflin-St Jeor 公式推估，僅供日常健康管理參考，<strong className="text-foreground font-semibold">非醫療處方或診斷</strong>。孕期、慢性病或特殊體況者，請諮詢專業醫師。
            </p>
            <div>
              <Link
                href="/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-accent hover:underline font-medium text-[11px]"
              >
                閱讀完整條款與免責聲明
                <ExternalLink className="w-3 h-3 stroke-[1.8]" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAcceptDisclaimer}
            className="mt-0.5 w-full bg-primary hover:opacity-90 text-primary-foreground font-medium py-2.5 px-3 rounded-full text-xs transition-[transform,opacity] duration-150 active:scale-[0.98] shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5 stroke-2" aria-hidden="true" />
            我已充分了解並同意，開始試算
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {/* 性別選擇微型膠囊 */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-foreground/80 px-0.5">
              性別
            </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleGenderChange("male")}
              className={`py-1.5 px-3 rounded-full text-xs font-semibold border transition-[transform,background-color,color,border-color] duration-150 active:scale-95 shadow-xs ${
                gender === "male"
                  ? "bg-primary text-primary-foreground border-transparent"
                  : "bg-surface text-foreground border-border hover:bg-surface-subtle"
              }`}
            >
              男 (Male)
            </button>
            <button
              type="button"
              onClick={() => handleGenderChange("female")}
              className={`py-1.5 px-3 rounded-full text-xs font-semibold border transition-[transform,background-color,color,border-color] duration-150 active:scale-95 shadow-xs ${
                gender === "female"
                  ? "bg-primary text-primary-foreground border-transparent"
                  : "bg-surface text-foreground border-border hover:bg-surface-subtle"
              }`}
            >
              女 (Female)
            </button>
          </div>
        </div>

        {/* 年齡 / 身高 / 體重 三欄語意輸入框 */}
        <div className="grid grid-cols-3 gap-2">
          <div className="flex flex-col gap-1">
            <label htmlFor="tdee-age" className="text-[11px] font-semibold text-foreground/85 px-0.5">
              年齡 (歲)
            </label>
            <input
              id="tdee-age"
              type="number"
              inputMode="numeric"
              value={age}
              onChange={handleAgeChange}
              placeholder="例如：28"
              min="10"
              max="120"
              className="w-full bg-surface border border-input-border/75 text-foreground rounded-xl px-2.5 py-1.5 text-xs shadow-xs focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 font-mono tabular-nums transition-[border-color,box-shadow] duration-150"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="tdee-height" className="text-[11px] font-semibold text-foreground/85 px-0.5">
              身高 (cm)
            </label>
            <input
              id="tdee-height"
              type="number"
              inputMode="decimal"
              value={height}
              onChange={handleHeightChange}
              placeholder="例如：175.5"
              min="50"
              max="250"
              step="0.1"
              className="w-full bg-surface border border-input-border/75 text-foreground rounded-xl px-2.5 py-1.5 text-xs shadow-xs focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 font-mono tabular-nums transition-[border-color,box-shadow] duration-150"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="tdee-weight" className="text-[11px] font-semibold text-foreground/85 px-0.5">
              體重 (kg)
            </label>
            <input
              id="tdee-weight"
              type="number"
              inputMode="decimal"
              value={weight}
              onChange={handleWeightChange}
              placeholder="例如：68.5"
              min="20"
              max="300"
              step="0.1"
              className="w-full bg-surface border border-input-border/75 text-foreground rounded-xl px-2.5 py-1.5 text-xs shadow-xs focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 font-mono tabular-nums transition-[border-color,box-shadow] duration-150"
            />
          </div>
        </div>

        {/* 日常活動強度下拉選單 */}
        <div className="flex flex-col gap-1">
          <label htmlFor="tdee-activity" className="text-[11px] font-semibold text-foreground/85 px-0.5">
            日常活動強度 (PAL)
          </label>
          <select
            id="tdee-activity"
            value={activityLevel}
            onChange={handleActivityChange}
            className="w-full bg-surface border border-input-border/75 text-foreground rounded-xl px-2.5 py-2 text-xs shadow-xs focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 transition-[border-color,box-shadow] duration-150"
          >
            {ACTIVITY_OPTIONS.map(function renderOption(opt) {
              return (
                <option key={opt.value} value={opt.value}>
                  {opt.label} ({opt.description}) ×{opt.value}
                </option>
              );
            })}
          </select>
        </div>

        {/* 計算結果區塊 */}
        {calcResult ? (
          <div className="flex flex-col gap-2.5 pt-1">
            {/* 基礎指標數值小列 */}
            <div className="bg-surface border border-border rounded-xl p-2.5 flex items-center justify-between text-xs shadow-xs">
              <div className="flex flex-col">
                <span className="text-[10px] text-muted-foreground font-medium">基礎代謝 (BMR)</span>
                <span className="font-bold text-foreground font-mono tabular-nums">
                  {calcResult.bmr} <span className="text-[10px] font-normal text-muted-foreground">kcal</span>
                </span>
              </div>

              <div className="h-6 w-px bg-border/60" />

              <div className="flex flex-col">
                <span className="text-[10px] text-muted-foreground">總消耗 (TDEE)</span>
                <span className="font-semibold text-foreground font-mono tabular-nums">
                  {calcResult.tdee} <span className="text-[10px] font-normal text-muted-foreground">kcal</span>
                </span>
              </div>

              <div className="h-6 w-px bg-border" />

              <div className="flex flex-col">
                <span className="text-[10px] text-muted-foreground">建議蛋白質</span>
                <span className="font-semibold text-foreground font-mono tabular-nums">
                  {calcResult.proteinRange.min}~{calcResult.proteinRange.max}{" "}
                  <span className="text-[10px] font-normal text-muted-foreground">g/日</span>
                </span>
              </div>
            </div>

            {/* 雙模式套用目標按鈕卡片（上下分層防截斷排版） */}
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => handleSelectTarget(calcResult.fatLossCalories)}
                className="bg-surface hover:bg-surface-subtle border border-border hover:border-foreground/30 rounded-xl p-2.5 text-left flex flex-col justify-between gap-1.5 transition-[transform,background-color,border-color] duration-150 active:scale-[0.98] shadow-2xs group cursor-pointer"
              >
                <div className="flex items-center gap-1 text-[11px] font-semibold text-foreground">
                  <Flame className="w-3.5 h-3.5 text-danger stroke-2 shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">高效減脂 (-20%)</span>
                </div>
                <div className="flex items-baseline justify-between w-full">
                  <div className="flex items-baseline gap-0.5">
                    <span className="text-base font-bold text-foreground font-mono tabular-nums">
                      {calcResult.fatLossCalories}
                    </span>
                    <span className="text-[10px] text-muted-foreground">kcal</span>
                  </div>
                  <span className="text-[10px] text-accent font-medium group-hover:underline">
                    套用 →
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectTarget(calcResult.maintenanceCalories)}
                className="bg-surface hover:bg-surface-subtle border border-border hover:border-foreground/30 rounded-xl p-2.5 text-left flex flex-col justify-between gap-1.5 transition-[transform,background-color,border-color] duration-150 active:scale-[0.98] shadow-2xs group cursor-pointer"
              >
                <div className="flex items-center gap-1 text-[11px] font-semibold text-foreground">
                  <Scale className="w-3.5 h-3.5 text-success stroke-2 shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">維持體重</span>
                </div>
                <div className="flex items-baseline justify-between w-full">
                  <div className="flex items-baseline gap-0.5">
                    <span className="text-base font-bold text-foreground font-mono tabular-nums">
                      {calcResult.maintenanceCalories}
                    </span>
                    <span className="text-[10px] text-muted-foreground">kcal</span>
                  </div>
                  <span className="text-[10px] text-accent font-medium group-hover:underline">
                    套用 →
                  </span>
                </div>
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

        {/* 常駐精簡免責提醒 */}
        <p className="text-[10px] text-muted-foreground/70 text-center leading-normal">
          本試算僅供日常健康管理參考，非醫療處方診斷。
        </p>
      </div>
    )}
  </Accordion>
  );
}
