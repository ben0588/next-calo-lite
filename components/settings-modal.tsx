"use client";

import { useRef, useState, useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Settings,
  Database,
  ShieldCheck,
  Scale,
  Info,
  Smartphone,
  Share,
  Plus,
  CheckCircle,
  Download,
  Sparkles,
  Star,
  ExternalLink,
  Trash2,
  AlertTriangle,
  AlertCircle,
  Sun,
  Moon,
  Monitor,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "motion/react";
import { useCalo, CaloEntry } from "@/components/providers/calo-provider";
import { useTheme, ThemePreference } from "@/components/providers/theme-provider";
import { WaistGuideModal } from "@/components/body-metrics/waist-guide-modal";
import { TdeeCalculator } from "@/components/tdee-calculator";
import { Accordion } from "@/components/ui/accordion";
import { UserProfile, calculateTdee } from "@/lib/tdee";
import { BodyMetricEntry, BodyMetricsSettings } from "@/lib/body-metrics";
import { RefeedSettings, getLocalDateString } from "@/lib/refeed";
import { HiddenTagRecord } from "@/lib/tags";
import { usePwaInstall } from "@/hooks/usePwaInstall";

export type SettingsSection = "tdee" | "refeed" | "metrics" | "pwa" | "backup" | "reset";

const emptySubscribe = () => () => {};

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSection?: SettingsSection | null;
}

export function SettingsModal(props: SettingsModalProps) {
  const { isOpen, onClose, initialSection = null } = props;
  const {
    entries,
    targetCalories,
    userProfile,
    metricSettings,
    refeedSettings,
    saveUserProfile,
    updateTargetCalories,
    updateMetricSettings,
    updateRefeedSettings,
    exportBackup,
    restoreBackup,
    clearLocalData,
  } = useCalo();
  const { data: session } = useSession();
  const { theme, setTheme } = useTheme();
  const isMounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [isConfirmClearOpen, setIsConfirmClearOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [isWaistGuideOpen, setIsWaistGuideOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const computedTdee = userProfile ? calculateTdee(userProfile)?.tdee : null;

  // Esc 關閉設定視窗並於開啟時鎖定背景捲動
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (isConfirmClearOpen && !isClearing) {
          setIsConfirmClearOpen(false);
        } else if (!isConfirmClearOpen && !isWaistGuideOpen) {
          onClose();
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isConfirmClearOpen, isClearing, isWaistGuideOpen, onClose]);

  function showToast(message: string, type: "success" | "error" = "success") {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  }

  async function handleExecuteClear() {
    try {
      setIsClearing(true);
      await clearLocalData();
      setIsConfirmClearOpen(false);
      onClose(); // 關閉設定視窗，帶使用者回首頁親見清空成果
      showToast("本機資料已徹底清空，所有設定與紀錄已恢復初始狀態", "success");
    } catch {
      setIsConfirmClearOpen(false);
      showToast("清空本機資料失敗，請重新整理頁面後再試", "error");
    } finally {
      setIsClearing(false);
    }
  }

  // 手風琴展開狀態：預設全數收合，或依外部快捷入口（如「試算 TDEE」）直接展開對應區塊
  const [activeSection, setActiveSection] = useState<SettingsSection | null>(initialSection);
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setActiveSection(initialSection);
    }
  }
  const { status: pwaStatus, promptInstall, justInstalled } = usePwaInstall();

  // 頂部動態 Toast 節點 (透過 Portal 掛載於 document.body，永不被任何上層容器裁切)
  const toastNode = (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-5 left-1/2 -translate-x-1/2 z-[80] pointer-events-none"
    >
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 400, damping: 28 }}
            className={`flex items-center gap-2.5 px-4.5 py-2.5 rounded-full shadow-[0_12px_40px_rgba(0,0,0,0.25)] backdrop-blur-xl border text-xs font-semibold ${
              toast.type === "success"
                ? "bg-primary text-primary-foreground border-border"
                : "bg-danger-solid text-danger-foreground border-danger/30"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle className="w-4 h-4 text-success-fill shrink-0 stroke-[2.2]" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 text-danger-foreground shrink-0 stroke-[2.2]" aria-hidden="true" />
            )}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  if (!isMounted) return null;

  if (!isOpen) {
    if (!toast) return null;
    return createPortal(toastNode, document.body);
  }

  function handleToggleTdee() {
    setActiveSection(function toggle(prev) {
      return prev === "tdee" ? null : "tdee";
    });
  }

  function handleToggleRefeed() {
    setActiveSection(function toggle(prev) {
      return prev === "refeed" ? null : "refeed";
    });
  }

  function handleToggleMetrics() {
    setActiveSection(function toggle(prev) {
      return prev === "metrics" ? null : "metrics";
    });
  }

  function handleTogglePwa() {
    setActiveSection(function toggle(prev) {
      return prev === "pwa" ? null : "pwa";
    });
  }

  function handleToggleBackup() {
    setActiveSection(function toggle(prev) {
      return prev === "backup" ? null : "backup";
    });
  }

  function handleToggleReset() {
    setActiveSection(function toggle(prev) {
      return prev === "reset" ? null : "reset";
    });
  }

  // 套用 TDEE 試算目標
  async function handleApplyTarget(newTarget: number, profile: UserProfile) {
    await Promise.all([
      updateTargetCalories(newTarget),
      saveUserProfile(profile),
    ]);
    setFeedbackMessage(`已套用每日目標 ${newTarget} kcal！`);
    setTimeout(function clearAndClose() {
      setFeedbackMessage(null);
      onClose();
    }, 700);
  }

  // 匯出備份
  function handleExportClick() {
    exportBackup();
    showToast(`已匯出 ${entries.length} 筆備份資料！`, "success");
  }

  // 觸發上傳
  function handleTriggerImport() {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  }

  // 讀取並檢驗還原檔案
  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }

    // [資安防護] 限制匯入檔案大小上限，防止惡意超大檔案導致瀏覽器記憶體耗盡 (OOM)
    const MAX_BACKUP_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
    if (file.size > MAX_BACKUP_FILE_SIZE) {
      showToast("備份檔案過大（上限 10 MB），請確認檔案是否正確。", "error");
      return;
    }

    const reader = new FileReader();

    reader.onload = async function handleFileLoaded(event) {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);

        if (!parsed || typeof parsed !== "object") {
          throw new Error("格式無效");
        }

        const validEntries: CaloEntry[] = [];
        // [資安防護] 限制匯入條目數量上限，防止惡意構造的超大 JSON 耗盡 IndexedDB 配額
        const MAX_IMPORT_ENTRIES = 50000;
        const rawEntries = (Array.isArray(parsed.entries)
          ? parsed.entries
          : Array.isArray(parsed)
          ? parsed
          : []).slice(0, MAX_IMPORT_ENTRIES);

        for (const item of rawEntries) {
          if (
            item &&
            typeof item.id === "string" &&
            typeof item.name === "string" &&
            item.name.length <= 200 &&                          // [資安] 名稱長度上限
            typeof item.calories === "number" &&
            Number.isFinite(item.calories) &&                   // [資安] 排除 Infinity / NaN
            item.calories >= 0 && item.calories <= 99999 &&     // [資安] 合理數值範圍
            typeof item.createdAt === "number" &&
            Number.isFinite(item.createdAt) &&                  // [資安] 排除非法時間戳
            item.createdAt > 0
          ) {
            const validEntry: CaloEntry = {
              id: item.id.slice(0, 100),                        // [資安] ID 長度上限
              name: item.name.trim().slice(0, 200),             // [資安] 名稱截斷
              calories: item.calories,
              createdAt: item.createdAt,
            };
            if (typeof item.protein === "number" && Number.isFinite(item.protein) && item.protein >= 0 && item.protein <= 9999) {
              validEntry.protein = item.protein;
            }
            validEntries.push(validEntry);
          }
        }

        const validTarget =
          typeof parsed.targetCalories === "number" &&
          parsed.targetCalories >= 500 &&
          parsed.targetCalories <= 10000
            ? parsed.targetCalories
            : targetCalories;

        let validProfile: UserProfile | null = null;
        if (
          parsed.userProfile &&
          typeof parsed.userProfile === "object" &&
          (parsed.userProfile.gender === "male" || parsed.userProfile.gender === "female") &&
          typeof parsed.userProfile.age === "number" &&
          typeof parsed.userProfile.height === "number" &&
          typeof parsed.userProfile.weight === "number" &&
          typeof parsed.userProfile.activityLevel === "number"
        ) {
          validProfile = parsed.userProfile;
        }

        const validMetrics: BodyMetricEntry[] = [];
        if (Array.isArray(parsed.metrics)) {
          for (const m of parsed.metrics) {
            if (m && typeof m.id === "string" && typeof m.date === "string" && typeof m.updatedAt === "number") {
              const entry: BodyMetricEntry = {
                id: m.id,
                date: m.date,
                updatedAt: m.updatedAt,
              };
              if (typeof m.weightKg === "number" && !isNaN(m.weightKg)) {
                entry.weightKg = m.weightKg;
              }
              if (typeof m.waistCm === "number" && !isNaN(m.waistCm)) {
                entry.waistCm = m.waistCm;
              }
              if (typeof m.note === "string") {
                entry.note = m.note;
              }
              if (typeof m.deletedAt === "number") {
                entry.deletedAt = m.deletedAt;
              }
              validMetrics.push(entry);
            }
          }
        }

        let validMetricSettings: BodyMetricsSettings | null = null;
        if (parsed.metricSettings && typeof parsed.metricSettings === "object") {
          validMetricSettings = {
            trackWeight: Boolean(parsed.metricSettings.trackWeight),
            trackWaist: Boolean(parsed.metricSettings.trackWaist),
            ...(typeof parsed.metricSettings.initialWeightKg === "number" ? { initialWeightKg: parsed.metricSettings.initialWeightKg } : {}),
            ...(typeof parsed.metricSettings.targetWeightKg === "number" ? { targetWeightKg: parsed.metricSettings.targetWeightKg } : {}),
          };
        }

        let validRefeedSettings: RefeedSettings | null = null;
        if (parsed.refeedSettings && typeof parsed.refeedSettings === "object") {
          validRefeedSettings = {
            enabled: Boolean(parsed.refeedSettings.enabled),
            intervalDays: typeof parsed.refeedSettings.intervalDays === "number" ? parsed.refeedSettings.intervalDays : 7,
            startDate: typeof parsed.refeedSettings.startDate === "string" ? parsed.refeedSettings.startDate : "",
            customExtraCalories: typeof parsed.refeedSettings.customExtraCalories === "number" ? parsed.refeedSettings.customExtraCalories : 400,
          };
        }

        let validHiddenTags: HiddenTagRecord[] | null = null;
        if (Array.isArray(parsed.hiddenTags)) {
          validHiddenTags = [];
          for (const item of parsed.hiddenTags) {
            if (
              item &&
              typeof item === "object" &&
              typeof item.normalizedName === "string" &&
              typeof item.originalName === "string" &&
              typeof item.hiddenAt === "number"
            ) {
              validHiddenTags.push({
                normalizedName: item.normalizedName,
                originalName: item.originalName,
                hiddenAt: item.hiddenAt,
              });
            }
          }
        }

        await restoreBackup(
          validEntries,
          validTarget,
          validProfile,
          validMetrics,
          validMetricSettings,
          validRefeedSettings,
          validHiddenTags
        );
        onClose(); // 關閉設定視窗，帶使用者回首頁親見還原成果
        showToast(`還原成功！已恢復 ${validEntries.length} 筆飲食紀錄與設定。`, "success");
      } catch (err) {
        console.error("還原失敗", err);
        showToast("還原失敗：檔案格式不正確或已毀損。", "error");
      }
    };

    reader.readAsText(file);
  }

  // 切換體重追蹤開關
  function handleToggleWeightTrack() {
    updateMetricSettings({ trackWeight: !metricSettings.trackWeight });
  }

  // 切換腰圍追蹤開關
  function handleToggleWaistTrack() {
    updateMetricSettings({ trackWaist: !metricSettings.trackWaist });
  }

  const themeOptions: { id: ThemePreference; label: string; icon: typeof Monitor }[] = [
    { id: "system", label: "系統", icon: Monitor },
    { id: "light", label: "淺色", icon: Sun },
    { id: "dark", label: "深色", icon: Moon },
  ];

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-4 animate-overlay-enter"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="w-full max-w-md max-h-[92dvh] bg-card-solid border border-border rounded-2xl p-4 sm:p-5 shadow-2xl flex flex-col gap-2.5 sm:gap-3 animate-dialog-enter"
      >
        {/* 頂部標題與關閉按鈕：固定 shrink-0 */}
        <div className="flex items-center justify-between border-b border-border pb-2.5 shrink-0">
          <h2 id="settings-modal-title" className="text-base font-bold text-foreground flex items-center gap-2">
            <Settings className="w-4.5 h-4.5 stroke-[2.2] text-foreground" aria-hidden="true" /> 設定與資料備份
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉設定視窗"
            className="text-muted-foreground hover:text-foreground text-sm font-medium px-2 py-1 rounded-lg hover:bg-muted transition-colors"
          >
            ✕
          </button>
        </div>

        {/* 外觀主題快速切換列 (跟隨系統 / 淺色 / 深色) */}
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-muted/60 border border-border shrink-0">
          <span className="text-xs font-semibold text-foreground">外觀主題</span>
          <div
            role="radiogroup"
            aria-label="選擇外觀主題"
            className="grid grid-cols-3 p-0.5 rounded-full bg-surface-subtle border border-border gap-0.5"
          >
            {themeOptions.map((opt) => {
              const Icon = opt.icon;
              const isActive = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  onClick={() => setTheme(opt.id)}
                  className={`inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-[transform,background-color,color,box-shadow] duration-150 active:scale-95 cursor-pointer whitespace-nowrap ${
                    isActive
                      ? "bg-surface text-foreground font-semibold shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 stroke-[1.8]" aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 中間滾動內容區：flex-1 min-h-0 獨立內部捲動，防止穿透背景捲動 */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1 flex flex-col gap-2.5">
          {/* TDEE / BMR 科學試算模組 (P1) */}
          <TdeeCalculator
            initialProfile={userProfile}
            onApplyTarget={handleApplyTarget}
            isOpen={activeSection === "tdee"}
            onToggle={handleToggleTdee}
          />

          {/* 代謝重置日 (Refeed Day) 策略模組 */}
          <Accordion
            title="代謝重置日 (Refeed Day)"
            description="計畫性提高熱量，喚醒代謝與釋放壓力"
            icon={<Star className="w-4 h-4 stroke-[1.8] text-warning-fill fill-warning-fill/20" />}
            isOpen={activeSection === "refeed"}
            onToggle={handleToggleRefeed}
          >
            <div className="flex flex-col gap-3">
              <p className="text-xs text-muted-foreground leading-relaxed">
                長期熱量赤字或禁斷喜愛澱粉（如麵包）易導致瘦素驟降與代謝代償。定期安排「代謝重置日」吃回維持熱量，兼顧心理依從性且不囤積體脂肪。
              </p>

              {/* 啟用開關 */}
              <div className="flex items-center justify-between py-1 border-b border-border/60">
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-foreground">啟用重置日循環</span>
                  <span className="text-[11px] text-muted-foreground">到達週期之日在首頁與走勢圖標記 ⭐</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={refeedSettings.enabled}
                  aria-label="啟用代謝重置日循環"
                  onClick={() => updateRefeedSettings({ enabled: !refeedSettings.enabled })}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card-solid ${
                    refeedSettings.enabled
                      ? "bg-warning-solid border-warning-solid"
                      : "bg-muted border-input-border/60 shadow-inner"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full shadow-sm ring-1 transition-transform duration-200 ease-in-out ${
                      refeedSettings.enabled
                        ? "translate-x-5 bg-warning-foreground ring-transparent"
                        : "translate-x-0 bg-surface ring-border"
                    }`}
                  />
                </button>
              </div>

              {refeedSettings.enabled && (
                <div className="flex flex-col gap-3 pt-1">
                  {/* 週期天數選擇 */}
                  <div className="flex flex-col gap-1.5 text-xs">
                    <span className="text-muted-foreground">循環週期：</span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[5, 7, 10, 14].map((days) => (
                        <button
                          key={days}
                          type="button"
                          onClick={() => updateRefeedSettings({ intervalDays: days })}
                          className={`px-1 py-1.5 rounded-lg text-xs font-medium transition-colors text-center whitespace-nowrap ${
                            refeedSettings.intervalDays === days
                              ? "bg-warning-solid text-warning-foreground font-semibold shadow-2xs"
                              : "bg-muted hover:bg-surface-subtle-hover text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {days === 7 ? "7天 (推薦)" : `${days}天`}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 起算基準日 */}
                  <div className="flex items-center justify-between text-xs pt-0.5">
                    <label htmlFor="refeed-start-date" className="text-muted-foreground">基準日期：</label>
                    <input
                      id="refeed-start-date"
                      type="date"
                      value={refeedSettings.startDate || getLocalDateString()}
                      onChange={(e) => updateRefeedSettings({ startDate: e.target.value })}
                      className="px-3 py-1.5 text-xs bg-surface border border-input-border/75 rounded-xl text-foreground font-mono tabular-nums shadow-xs focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
                    />
                  </div>

                  {/* TDEE 智慧安全錨定提示卡 */}
                  <div className="rounded-lg bg-warning-fill/12 border border-warning-fill/25 p-2.5 flex flex-col gap-1.5">
                    <div className="flex items-center gap-1.5 text-warning font-semibold text-xs">
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>TDEE 智慧安全錨定</span>
                    </div>
                    {computedTdee ? (
                      <p className="text-[11px] text-muted-foreground leading-normal">
                        重置日目標將自動錨定在您的維持熱量{" "}
                        <strong className="text-foreground font-mono tabular-nums">{Math.round(computedTdee)} kcal</strong>
                        （赤字歸零），確保<strong>不超出 TDEE、100% 不囤積體脂肪</strong>！
                      </p>
                    ) : (
                      <div className="flex flex-col gap-1">
                        <p className="text-[11px] text-muted-foreground leading-normal">
                          尚未完成 TDEE 試算。當前重置日將以日常目標 +{refeedSettings.customExtraCalories} kcal（約一份優質麵包）進行補償。
                        </p>
                        <button
                          type="button"
                          onClick={handleToggleTdee}
                          className="self-start text-[11px] text-warning underline font-medium"
                        >
                          前往展開上方 TDEE 計算機 ➔
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 官方與國際醫學文獻引用標籤 */}
              <div className="flex flex-col gap-1.5 pt-1 border-t border-border/40">
                <span className="text-[11px] font-semibold text-muted-foreground">
                  實證文獻與官方指引：
                </span>
                <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                  <a
                    href="https://www.nature.com/articles/ijo2017206"
                    target="_blank"
                    rel="noopener noreferrer"
                    title="MATADOR 臨床試驗 (Nature / Int J Obes 2017)：間歇性維持熱量組多減 33% 脂肪"
                    className="inline-flex items-center justify-center gap-1 px-1.5 py-1 rounded-md border border-border bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground transition active:scale-95 text-center font-medium"
                  >
                    <span className="truncate">MATADOR研究(Nature)</span>
                    <ExternalLink className="w-2.5 h-2.5 stroke-[1.8] shrink-0" />
                  </a>
                  <a
                    href="https://pubmed.ncbi.nlm.nih.gov/11063440/"
                    target="_blank"
                    rel="noopener noreferrer"
                    title="瘦素調控與高碳水回補研究 (PubMed / Am J Clin Nutr 2000)：Dirlewanger et al."
                    className="inline-flex items-center justify-center gap-1 px-1.5 py-1 rounded-md border border-border bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground transition active:scale-95 text-center font-medium"
                  >
                    <span className="truncate">瘦素調控研究(PubMed)</span>
                    <ExternalLink className="w-2.5 h-2.5 stroke-[1.8] shrink-0" />
                  </a>
                </div>
                <p className="text-[10.5px] text-muted-foreground/80 leading-normal pt-0.5">
                  💡 貼心提醒：次日體重若微升屬肝醣水合之水分滯留，非體脂肪增加。
                </p>
              </div>
            </div>
          </Accordion>

          {/* 身體指標追蹤開關模組 (Body Metrics) */}
          <Accordion
            title="身體指標追蹤"
            description="每日體重與腰圍速記開關"
            icon={<Scale className="w-4 h-4 stroke-[1.8]" />}
            isOpen={activeSection === "metrics"}
            onToggle={handleToggleMetrics}
          >
            <div className="flex flex-col gap-3">
              <p className="text-xs text-muted-foreground leading-relaxed">
                啟用後可於主畫面每日速記 1 次體重或腰圍，並可在趨勢圖中檢視 7 日走勢。
              </p>

              <div className="flex flex-col gap-2.5 pt-1">
                {/* 體重追蹤開關 */}
                <div className="flex items-center justify-between py-1 border-b border-border/60">
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-foreground">體重追蹤 (Weight)</span>
                    <span className="text-[11px] text-muted-foreground">記錄每日體重 (kg) 與 7 日變化</span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={metricSettings.trackWeight}
                    aria-label="啟用體重追蹤"
                    onClick={handleToggleWeightTrack}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card-solid ${
                      metricSettings.trackWeight
                        ? "bg-primary border-primary"
                        : "bg-muted border-input-border/60 shadow-inner"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full shadow-sm ring-1 transition-transform duration-200 ease-in-out ${
                        metricSettings.trackWeight
                          ? "translate-x-5 bg-primary-foreground ring-transparent"
                          : "translate-x-0 bg-surface ring-border"
                      }`}
                    />
                  </button>
                </div>

                {/* 腰圍追蹤開關 */}
                <div className="flex items-center justify-between py-1 border-b border-border/60">
                  <div className="flex flex-col">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-foreground">腰圍追蹤 (Waist)</span>
                      <button
                        type="button"
                        onClick={() => setIsWaistGuideOpen(true)}
                        className="inline-flex items-center gap-0.5 text-[11px] text-accent hover:opacity-80 transition-opacity underline-offset-2 hover:underline"
                        title="查看標準測量方式"
                      >
                        <Info className="w-3 h-3 stroke-[1.8]" aria-hidden="true" />
                        <span>如何測量？</span>
                      </button>
                    </div>
                    <span className="text-[11px] text-muted-foreground">記錄每日腰圍 (cm) 監測體態</span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={metricSettings.trackWaist}
                    aria-label="啟用腰圍追蹤"
                    onClick={handleToggleWaistTrack}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card-solid ${
                      metricSettings.trackWaist
                        ? "bg-primary border-primary"
                        : "bg-muted border-input-border/60 shadow-inner"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full shadow-sm ring-1 transition-transform duration-200 ease-in-out ${
                        metricSettings.trackWaist
                          ? "translate-x-5 bg-primary-foreground ring-transparent"
                          : "translate-x-0 bg-surface ring-border"
                      }`}
                    />
                  </button>
                </div>

                {/* 輔助目標體重（若開啟體重追蹤） */}
                {metricSettings.trackWeight && (
                  <div className="flex items-center justify-between pt-1 text-xs">
                    <label htmlFor="target-weight-input" className="text-muted-foreground">目標體重 (kg)：</label>
                    <input
                      id="target-weight-input"
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      min="20"
                      max="300"
                      placeholder="選填"
                      value={metricSettings.targetWeightKg || ""}
                      onChange={function handleTargetWeightChange(e) {
                        const val = e.target.value ? parseFloat(e.target.value) : undefined;
                        updateMetricSettings({ targetWeightKg: val });
                      }}
                      className="w-24 px-3 py-1.5 text-xs bg-surface border border-input-border/75 rounded-xl text-foreground text-right font-mono tabular-nums shadow-xs focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
                    />
                  </div>
                )}
              </div>
            </div>
          </Accordion>

          {/* 手機 App (PWA) 安裝引導區塊 */}
          <Accordion
            title="手機 App 安裝 (PWA)"
            description="將 CaloLite 加入手機主畫面"
            icon={<Smartphone className="w-4 h-4 stroke-[1.8]" />}
            isOpen={activeSection === "pwa"}
            onToggle={handleTogglePwa}
          >
            <div className="flex flex-col gap-3">
              {/* 狀態：已安裝為 App */}
              {pwaStatus === "standalone" && (
                <div className="flex items-center gap-2 py-2">
                  <CheckCircle className="w-4 h-4 text-success stroke-[1.8] shrink-0" />
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-foreground">
                      {justInstalled ? "安裝成功！" : "已安裝為 App"}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      CaloLite 正以獨立 App 模式運行中，享受全螢幕無干擾體驗。
                    </span>
                  </div>
                </div>
              )}

              {/* 狀態：Chromium / Android 支援一鍵安裝 */}
              {pwaStatus === "installable" && (
                <div className="flex flex-col gap-2.5">
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    點擊下方按鈕即可將 CaloLite 安裝至手機主畫面，像原生 App 一樣開啟，無需網址列干擾。
                  </p>
                  <button
                    type="button"
                    onClick={promptInstall}
                    className="flex items-center justify-center gap-1.5 w-full bg-primary text-primary-foreground font-medium rounded-xl py-2.5 text-xs transition hover:opacity-90 active:scale-[0.98]"
                  >
                    <Download className="w-3.5 h-3.5 stroke-[1.8]" />
                    <span>安裝 CaloLite App</span>
                  </button>
                </div>
              )}

              {/* 狀態：iOS (Safari / Chrome / 內建瀏覽器) 條列安裝引導 */}
              {pwaStatus === "ios" && (
                <div className="flex flex-col gap-2.5">
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    iOS 系統（Safari / Chrome）請依以下步驟將 CaloLite 加入手機主畫面：
                  </p>
                  <ol className="flex flex-col gap-2">
                    <li className="flex items-start gap-2">
                      <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold shrink-0 mt-0.5">1</span>
                      <span className="text-xs text-foreground leading-relaxed">
                        點擊
                        <Share className="inline w-3.5 h-3.5 stroke-[1.8] mx-1 text-primary -translate-y-px" />
                        <strong>分享</strong>按鈕
                        <span className="block text-[11px] text-muted-foreground mt-0.5">
                          • Safari：位於底部工具列中央<br />
                          • Chrome：位於網址列右側或右下角「…」選單內
                        </span>
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold shrink-0 mt-0.5">2</span>
                      <span className="text-xs text-foreground leading-relaxed">
                        在分享選單中向下滑動，點選
                        <Plus className="inline w-3.5 h-3.5 stroke-[1.8] mx-1 text-primary -translate-y-px" />
                        <strong>「加入主畫面」</strong>
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold shrink-0 mt-0.5">3</span>
                      <span className="text-xs text-foreground leading-relaxed">
                        點擊右上角<strong>「新增」</strong>，即可在桌面如同原生 App 般隨開即記
                      </span>
                    </li>
                  </ol>
                </div>
              )}

              {/* 狀態：其他環境手動安裝引導 */}
              {pwaStatus === "manual" && (
                <div className="flex flex-col gap-2.5">
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    如欲安裝為獨立應用程式，請依以下步驟操作：
                  </p>
                  <ol className="flex flex-col gap-2">
                    <li className="flex items-start gap-2">
                      <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold shrink-0 mt-0.5">1</span>
                      <span className="text-xs text-foreground leading-relaxed">
                        點擊瀏覽器右上角或右下角選單（<strong>⋮</strong> 或 <strong>⋯</strong>）
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold shrink-0 mt-0.5">2</span>
                      <span className="text-xs text-foreground leading-relaxed">
                        點選<strong>「安裝應用程式」</strong>或<strong>「加到主畫面」</strong>
                      </span>
                    </li>
                  </ol>
                </div>
              )}

              {/* 底部補充說明 */}
              {pwaStatus !== "standalone" && (
                <p className="text-[11px] text-muted-foreground/70 leading-relaxed pt-0.5">
                  安裝後將以獨立全螢幕模式啟動，無網址列干擾，體驗等同原生 App。採用本機優先儲存，離線隨時可用。
                </p>
              )}
            </div>
          </Accordion>

          {/* 備份管理與隱私主權區塊 */}
          <Accordion
            title="資料備份與隱私主權"
            description="本地 IndexedDB 與 JSON 離線備份"
            icon={<Database className="w-4 h-4 stroke-[1.8]" />}
            isOpen={activeSection === "backup"}
            onToggle={handleToggleBackup}
          >
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <ShieldCheck className="w-3.5 h-3.5 text-foreground stroke-[1.8]" />
                  <span>本機優先 (Local-First) 與資料主權</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  預設 100% 離線保存於裝置端 IndexedDB。若使用第三方登入，將自動即時同步至個人加密雲端快照，支援跨裝置無縫使用。
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  您可隨時在帳號選單一鍵「徹底清空雲端備份（保留本機）」，亦可在此手動匯出離線備份，資料所有權 100% 歸您所有。
                </p>
                <Link
                  href="/privacy"
                  onClick={onClose}
                  className="inline-flex items-center gap-1 text-[11px] text-foreground hover:underline font-semibold w-fit pt-0.5"
                >
                  <span>查看隱私權承諾</span>
                  <span>→</span>
                </Link>
              </div>

              <div className="flex items-center gap-2 pt-1.5 border-t border-border/70">
                <button
                  type="button"
                  onClick={handleExportClick}
                  className="flex-1 bg-surface hover:bg-surface-subtle text-foreground border border-border px-3 py-2.5 rounded-full text-xs font-semibold transition-[transform,background-color] duration-150 active:scale-95 text-center shadow-xs"
                >
                  匯出備份 (.json)
                </button>

                <button
                  type="button"
                  onClick={handleTriggerImport}
                  className="flex-1 bg-surface hover:bg-surface-subtle text-foreground border border-border px-3 py-2.5 rounded-full text-xs font-semibold transition-[transform,background-color] duration-150 active:scale-95 text-center shadow-xs"
                >
                  匯入還原備份
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              {feedbackMessage && (
                <p className="text-xs text-primary font-medium text-center pt-1 animate-fade-in">
                  {feedbackMessage}
                </p>
              )}
            </div>
          </Accordion>

          {/* 資料重置與危險操作區塊 (Danger Zone) */}
          <Accordion
            title="重置與抹除本機"
            description="銷毀此裝置上的所有紀錄，恢復出廠狀態"
            icon={<Trash2 className="w-4 h-4 text-danger stroke-[1.8]" />}
            isOpen={activeSection === "reset"}
            onToggle={handleToggleReset}
          >
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-danger">
                  <AlertTriangle className="w-3.5 h-3.5 stroke-2" aria-hidden="true" />
                  <span>危險操作 (Danger Zone)</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  點擊下方按鈕將徹底抹除儲存於目前瀏覽器（IndexedDB）中的飲食紀錄、體態歷史、個人檔案與所有目標偏好，還原為初始安裝狀態。
                </p>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  若您已啟用雲端同步，清空本機後將自動暫停本裝置的同步，避免舊資料再次回填；您的雲端伺服器備份將不受影響。
                </p>
              </div>

              <div className="pt-2 border-t border-border/70 flex items-center justify-between gap-3">
                <span className="text-[11px] text-muted-foreground">此操作無法復原，建議先匯出備份</span>
                <button
                  type="button"
                  onClick={() => setIsConfirmClearOpen(true)}
                  className="shrink-0 inline-flex items-center gap-1.5 bg-danger-solid hover:opacity-90 text-danger-foreground px-3.5 py-2 rounded-full text-xs font-semibold transition-[transform,opacity] duration-150 active:scale-95 shadow-xs"
                >
                  <Trash2 className="w-3.5 h-3.5 stroke-2" aria-hidden="true" />
                  <span>清空本機資料</span>
                </button>
              </div>
            </div>
          </Accordion>
        </div>

        {/* 底部完成按鈕：固定 shrink-0 貼底 */}
        <div className="pt-2 border-t border-border flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full bg-primary text-primary-foreground font-medium rounded-full py-2.5 text-xs transition-[transform,opacity] duration-150 hover:opacity-90 active:scale-[0.98]"
          >
            完成
          </button>
        </div>
      </div>

      {/* 腰圍測量指引彈窗 */}
      <WaistGuideModal
        isOpen={isWaistGuideOpen}
        onClose={() => setIsWaistGuideOpen(false)}
      />

      {/* 頂部懸浮膠囊動態 Toast (Modal 開啟中亦可浮現) */}
      {toastNode}

      {/* 清除本機資料二次確認防呆彈窗 */}
      {isConfirmClearOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-overlay-enter"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isClearing) setIsConfirmClearOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-clear-title"
            className="bg-card-solid border border-border rounded-2xl p-5 max-w-sm w-full shadow-2xl flex flex-col gap-4 animate-dialog-enter"
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-danger/12 text-danger flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-1 min-w-0">
                <h3 id="confirm-clear-title" className="text-sm font-bold text-foreground">確定要清空本機資料嗎？</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  此動作將立即抹除儲存於此瀏覽器（IndexedDB）中的所有飲食記錄、自訂目標與體態數據。
                  <strong className="text-foreground block mt-1">此操作無法復原。</strong>
                </p>
                {session?.user && (
                  <p className="text-[11px] text-warning bg-warning-fill/12 border border-warning-fill/25 rounded-lg p-2 mt-1 leading-relaxed">
                    💡 您目前已登入雲端同步。清空本機後將自動為本裝置暫停同步，以確保本機清空狀態不會立刻被雲端資料覆蓋。
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-1 border-t border-border">
              <button
                type="button"
                onClick={async () => {
                  handleExportClick();
                  await handleExecuteClear();
                }}
                disabled={isClearing}
                className="w-full bg-surface hover:bg-surface-subtle text-foreground border border-border py-2 px-3 rounded-full text-xs font-semibold transition-[transform,background-color] duration-150 active:scale-95 flex items-center justify-center gap-1.5 shadow-xs"
              >
                <Download className="w-3.5 h-3.5 stroke-2" aria-hidden="true" />
                <span>先下載備份 (.json) 再清空</span>
              </button>

              <button
                type="button"
                onClick={handleExecuteClear}
                disabled={isClearing}
                className="w-full bg-danger-solid hover:opacity-90 text-danger-foreground py-2 px-3 rounded-full text-xs font-semibold transition-[transform,opacity] duration-150 active:scale-95 flex items-center justify-center gap-1.5 shadow-xs"
              >
                <Trash2 className="w-3.5 h-3.5 stroke-2" aria-hidden="true" />
                <span>{isClearing ? "正在清空…" : "不備份，直接清空本機"}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsConfirmClearOpen(false)}
                disabled={isClearing}
                className="w-full py-1.5 text-xs text-muted-foreground hover:text-foreground font-medium transition-colors text-center"
              >
                取消
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return createPortal(modalContent, document.body);
}


