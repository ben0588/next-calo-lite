"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Settings, Database, ShieldCheck } from "lucide-react";
import { useCalo, CaloEntry } from "@/components/providers/calo-provider";
import { TdeeCalculator } from "@/components/tdee-calculator";
import { Accordion } from "@/components/ui/accordion";
import { UserProfile } from "@/lib/tdee";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SettingsModal(props: SettingsModalProps) {
  const { isOpen, onClose } = props;
  const {
    entries,
    targetCalories,
    userProfile,
    saveUserProfile,
    updateTargetCalories,
    exportBackup,
    restoreBackup,
  } = useCalo();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<"tdee" | "backup" | null>("tdee");

  if (!isOpen) {
    return null;
  }

  function handleToggleTdee() {
    setActiveSection(function toggle(prev) {
      return prev === "tdee" ? null : "tdee";
    });
  }

  function handleToggleBackup() {
    setActiveSection(function toggle(prev) {
      return prev === "backup" ? null : "backup";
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
    setFeedbackMessage(`已匯出 ${entries.length} 筆備份資料！`);
    setTimeout(function clearMsg() {
      setFeedbackMessage(null);
    }, 3000);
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

    const reader = new FileReader();

    reader.onload = async function handleFileLoaded(event) {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);

        if (!parsed || typeof parsed !== "object") {
          throw new Error("格式無效");
        }

        const validEntries: CaloEntry[] = [];
        const rawEntries = Array.isArray(parsed.entries)
          ? parsed.entries
          : Array.isArray(parsed)
          ? parsed
          : [];

        for (const item of rawEntries) {
          if (
            item &&
            typeof item.id === "string" &&
            typeof item.name === "string" &&
            typeof item.calories === "number" &&
            typeof item.createdAt === "number"
          ) {
            const validEntry: CaloEntry = {
              id: item.id,
              name: item.name,
              calories: item.calories,
              createdAt: item.createdAt,
            };
            if (typeof item.protein === "number" && !isNaN(item.protein) && item.protein >= 0) {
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

        await restoreBackup(validEntries, validTarget, validProfile);
        setFeedbackMessage(`還原成功！已恢復 ${validEntries.length} 筆紀錄${validProfile ? "與身體參數" : ""}。`);
      } catch (err) {
        console.error("還原失敗", err);
        setFeedbackMessage("還原失敗：檔案格式不正確或已毀損。");
      }

      setTimeout(function clearMsg() {
        setFeedbackMessage(null);
      }, 4000);
    };

    reader.readAsText(file);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-fade-in">
      <div className="w-full max-w-sm max-h-[85vh] bg-card border border-border rounded-2xl p-5 shadow-lg flex flex-col gap-3">
        {/* 頂部標題與關閉按鈕：固定 shrink-0 */}
        <div className="flex items-center justify-between border-b border-border pb-3 shrink-0">
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <Settings className="w-4.5 h-4.5 stroke-[2.2] text-foreground" /> 設定與資料備份
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground text-sm font-medium px-2 py-1 rounded-lg hover:bg-muted transition"
          >
            ✕
          </button>
        </div>

        {/* 中間滾動內容區：flex-1 min-h-0 獨立內部捲動，徹底杜絕按鈕壓縮切版 */}
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar pr-0.5 flex flex-col gap-3">
          {/* TDEE / BMR 科學試算模組 (P1) */}
          <TdeeCalculator
            initialProfile={userProfile}
            onApplyTarget={handleApplyTarget}
            isOpen={activeSection === "tdee"}
            onToggle={handleToggleTdee}
          />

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
                  <ShieldCheck className="w-3.5 h-3.5 text-primary stroke-[1.8]" />
                  <span>100% 離線儲存與資料主權</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  您的所有飲食與身體數據皆保存於裝置端 IndexedDB，絕不回傳任何外部伺服器。
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  建議定期匯出備份以防瀏覽器清除暫存。
                </p>
                <Link
                  href="/privacy"
                  onClick={onClose}
                  className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline font-medium w-fit pt-0.5"
                >
                  <span>查看隱私權承諾</span>
                  <span>→</span>
                </Link>
              </div>

              <div className="flex items-center gap-2 pt-1 border-t border-border/70">
                <button
                  type="button"
                  onClick={handleExportClick}
                  className="flex-1 bg-muted hover:bg-border/60 text-foreground border border-border px-3 py-2 rounded-xl text-xs font-medium transition active:scale-95 text-center"
                >
                  匯出備份 (.json)
                </button>

                <button
                  type="button"
                  onClick={handleTriggerImport}
                  className="flex-1 bg-muted hover:bg-border/60 text-foreground border border-border px-3 py-2 rounded-xl text-xs font-medium transition active:scale-95 text-center"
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
        </div>

        {/* 底部完成按鈕：固定 shrink-0 貼底 */}
        <div className="pt-2 border-t border-border flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full bg-primary text-primary-foreground font-medium rounded-xl py-2 text-xs transition hover:opacity-90 active:scale-[0.98]"
          >
            完成
          </button>
        </div>
      </div>
    </div>
  );
}


