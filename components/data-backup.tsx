"use client";

import { useRef, useState } from "react";

interface CaloEntry {
  id: string;
  name: string;
  calories: number;
  protein?: number;
  createdAt: number;
}

interface BackupPayload {
  version: number;
  exportedAt: number;
  targetCalories: number;
  entries: CaloEntry[];
}

interface DataBackupProps {
  entries: CaloEntry[];
  targetCalories: number;
  onRestore: (restoredEntries: CaloEntry[], restoredTarget: number) => void;
}

export function DataBackup(props: DataBackupProps) {
  const { entries, targetCalories, onRestore } = props;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // 一鍵備份匯出 JSON 檔案
  function handleExport() {
    const payload: BackupPayload = {
      version: 1,
      exportedAt: Date.now(),
      targetCalories,
      entries,
    };

    const dataString = JSON.stringify(payload, null, 2);
    const blob = new Blob([dataString], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const now = new Date();
    const dateStr = `${now.getFullYear()}${(now.getMonth() + 1).toString().padStart(2, "0")}${now.getDate().toString().padStart(2, "0")}`;

    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `calo-lite-backup-${dateStr}.json`;
    anchor.click();

    URL.revokeObjectURL(url);
    setMessage(`已成功匯出 ${entries.length} 筆備份資料！`);
    setTimeout(function clearMsg() {
      setMessage(null);
    }, 3000);
  }

  // 觸發原生檔案選擇器
  function handleTriggerImport() {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  }

  // 讀取並檢驗上傳的 JSON 檔案
  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();

    reader.onload = function handleFileLoaded(event) {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);

        // 資料結構檢驗防線
        if (!parsed || typeof parsed !== "object") {
          throw new Error("備份檔案格式無效");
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
            const validItem: CaloEntry = {
              id: item.id,
              name: item.name,
              calories: item.calories,
              createdAt: item.createdAt,
            };
            if (typeof item.protein === "number" && !isNaN(item.protein) && item.protein >= 0) {
              validItem.protein = item.protein;
            }
            validEntries.push(validItem);
          }
        }

        const validTarget =
          typeof parsed.targetCalories === "number" &&
          parsed.targetCalories >= 500 &&
          parsed.targetCalories <= 10000
            ? parsed.targetCalories
            : targetCalories;

        onRestore(validEntries, validTarget);
        setMessage(`還原成功！已匯入 ${validEntries.length} 筆飲食紀錄。`);
      } catch (err) {
        console.error("還原失敗", err);
        setMessage("還原失敗：檔案格式不正確或已損毀。");
      }

      setTimeout(function clearMsg() {
        setMessage(null);
      }, 4000);
    };

    reader.readAsText(file);
  }

  return (
    <footer className="mt-4 pt-4 border-t border-border flex flex-col items-center gap-2">
      <div className="flex items-center gap-2 text-xs">
        <button
          type="button"
          onClick={handleExport}
          className="bg-card border border-border text-foreground hover:bg-muted px-3 py-1.5 rounded-xl font-medium transition active:scale-95 shadow-2xs"
        >
          一鍵備份匯出 (.json)
        </button>

        <button
          type="button"
          onClick={handleTriggerImport}
          className="bg-card border border-border text-foreground hover:bg-muted px-3 py-1.5 rounded-xl font-medium transition active:scale-95 shadow-2xs"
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

      {/* 狀態反饋訊息 */}
      {message && (
        <span className="text-xs text-primary font-medium transition animate-fade-in">
          {message}
        </span>
      )}
    </footer>
  );
}
