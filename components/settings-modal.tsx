"use client";

import { useRef, useState } from "react";
import { Settings } from "lucide-react";
import { useCalo, CaloEntry } from "@/components/providers/calo-provider";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SettingsModal(props: SettingsModalProps) {
  const { isOpen, onClose } = props;
  const { entries, targetCalories, exportBackup, restoreBackup } = useCalo();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  if (!isOpen) {
    return null;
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
            validEntries.push({
              id: item.id,
              name: item.name,
              calories: item.calories,
              createdAt: item.createdAt,
            });
          }
        }

        const validTarget =
          typeof parsed.targetCalories === "number" &&
          parsed.targetCalories >= 500 &&
          parsed.targetCalories <= 10000
            ? parsed.targetCalories
            : targetCalories;

        await restoreBackup(validEntries, validTarget);
        setFeedbackMessage(`還原成功！已恢復 ${validEntries.length} 筆飲食紀錄。`);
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
      <div className="w-full max-w-sm bg-card border border-border rounded-2xl p-5 shadow-lg flex flex-col gap-4">
        {/* 標題與關閉按鈕 */}
        <div className="flex items-center justify-between border-b border-border pb-3">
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

        {/* 備份管理區塊 */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-foreground">
              資料持久化與主權
            </span>
            <p className="text-xs text-muted-foreground leading-relaxed">
              您的資料皆儲存於本地 IndexedDB。建議定期匯出備份以防止瀏覽器暫存被清理。
            </p>
          </div>

          <div className="flex items-center gap-2 pt-1">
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

        {/* 底部完成按鈕 */}
        <div className="pt-2 border-t border-border flex justify-end">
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
