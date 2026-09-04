"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { get, set } from "idb-keyval";

export interface CaloEntry {
  id: string;
  name: string;
  calories: number;
  createdAt: number;
}

interface BackupPayload {
  version: number;
  exportedAt: number;
  targetCalories: number;
  entries: CaloEntry[];
}

interface CaloContextValue {
  entries: CaloEntry[];
  targetCalories: number;
  hasMounted: boolean;
  addEntry: (name: string, calories: number, recordTimestamp?: number) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
  updateTargetCalories: (newTarget: number) => Promise<void>;
  exportBackup: () => void;
  restoreBackup: (importedEntries: CaloEntry[], importedTarget: number) => Promise<void>;
}

const ALL_ENTRIES_KEY = "calo_lite_all_entries";
const LEGACY_TODAY_KEY = "calo_lite_today_entries";
const TARGET_STORAGE_KEY = "calo_lite_target_calories";
const DEFAULT_TARGET_CALORIES = 2000;

const CaloContext = createContext<CaloContextValue | null>(null);

export function CaloProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<CaloEntry[]>([]);
  const [targetCalories, setTargetCalories] = useState<number>(DEFAULT_TARGET_CALORIES);
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    let isCurrent = true;

    // 瀏覽器端非同步載入 IndexedDB 全量資料與目標設定
    async function loadData() {
      try {
        const [savedAll, savedLegacy, savedTarget] = await Promise.all([
          get<CaloEntry[]>(ALL_ENTRIES_KEY),
          get<CaloEntry[]>(LEGACY_TODAY_KEY),
          get<number>(TARGET_STORAGE_KEY),
        ]);

        if (isCurrent) {
          let loadedEntries: CaloEntry[] = [];

          if (savedAll && Array.isArray(savedAll)) {
            loadedEntries = savedAll;
          } else if (savedLegacy && Array.isArray(savedLegacy)) {
            // 平滑相容遷移 P0/P1 舊單日資料
            loadedEntries = savedLegacy;
            await set(ALL_ENTRIES_KEY, savedLegacy);
          }

          setEntries(loadedEntries);

          if (typeof savedTarget === "number" && savedTarget >= 500 && savedTarget <= 10000) {
            setTargetCalories(savedTarget);
          }
        }
      } catch (error) {
        console.error("載入 IndexedDB 失敗", error);
      } finally {
        // 解除 Mount Guard，杜絕 SSR 水合衝突
        if (isCurrent) {
          setHasMounted(true);
        }
      }
    }

    loadData();

    return function cleanup() {
      isCurrent = false;
    };
  }, []);

  // 解決 iOS Safari / Chrome 鍵盤收合 (縮小鍵盤) 時殘留 window 滾動偏移之 WebKit 破版 Bug
  useEffect(() => {
    // 硬歸零視窗與根容器滾動位移，避免 smooth 動畫在 WKWebView 中被瀏覽器排版中斷
    function forceResetScroll() {
      if (
        window.scrollY !== 0 ||
        document.documentElement.scrollTop !== 0 ||
        document.body.scrollTop !== 0
      ) {
        window.scrollTo(0, 0);
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
      }
    }

    // 階梯式排程重置：涵蓋 Safari 快速收合 (50ms) 與 Chrome 工具列長動畫 (150ms, 300ms, 500ms)
    function scheduleReset() {
      setTimeout(forceResetScroll, 50);
      setTimeout(forceResetScroll, 150);
      setTimeout(forceResetScroll, 300);
      setTimeout(forceResetScroll, 500);
    }

    function handleFocusOut(e: Event) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")
      ) {
        scheduleReset();
      }
    }

    const viewport = window.visualViewport;
    let lastViewportHeight = viewport ? viewport.height : window.innerHeight;

    function handleViewportResize() {
      if (!viewport) return;
      const currentHeight = viewport.height;
      // 關鍵突破：當可視高度顯著增加超過 100px（代表虛擬鍵盤已退下）
      if (currentHeight > lastViewportHeight + 100) {
        // iOS Chrome 152 縮小鍵盤時不會主動觸發 blur，此處主動 blur 強制解除輸入狀態
        const active = document.activeElement;
        if (
          active instanceof HTMLInputElement ||
          active instanceof HTMLTextAreaElement ||
          active instanceof HTMLSelectElement
        ) {
          active.blur();
        }
        scheduleReset();
      }
      lastViewportHeight = currentHeight;
    }

    // 同時監聽 focusout 與 Capture 階段的 blur，確保在 Chrome WKWebView 中第一時間捕獲
    window.addEventListener("focusout", handleFocusOut);
    window.addEventListener("blur", handleFocusOut, true);

    if (viewport) {
      viewport.addEventListener("resize", handleViewportResize);
      viewport.addEventListener("scroll", forceResetScroll);
    }

    return function cleanup() {
      window.removeEventListener("focusout", handleFocusOut);
      window.removeEventListener("blur", handleFocusOut, true);
      if (viewport) {
        viewport.removeEventListener("resize", handleViewportResize);
        viewport.removeEventListener("scroll", forceResetScroll);
      }
    };
  }, []);

  // 新增飲食紀錄
  async function addEntry(name: string, calories: number, recordTimestamp?: number) {
    const newEntry: CaloEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      calories,
      createdAt: recordTimestamp || Date.now(),
    };

    const nextEntries = [newEntry, ...entries];
    setEntries(nextEntries);

    try {
      await set(ALL_ENTRIES_KEY, nextEntries);
    } catch (error) {
      console.error("寫入 IndexedDB 失敗", error);
    }
  }

  // 刪除單筆飲食紀錄
  async function deleteEntry(id: string) {
    const nextEntries = entries.filter(function matchNot(entry) {
      return entry.id !== id;
    });

    setEntries(nextEntries);

    try {
      await set(ALL_ENTRIES_KEY, nextEntries);
    } catch (error) {
      console.error("刪除自 IndexedDB 失敗", error);
    }
  }

  // 更新每日目標熱量
  async function updateTargetCalories(newTarget: number) {
    setTargetCalories(newTarget);
    try {
      await set(TARGET_STORAGE_KEY, newTarget);
    } catch (error) {
      console.error("更新目標熱量失敗", error);
    }
  }

  // 一鍵匯出備份 JSON 檔案
  function exportBackup() {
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
  }

  // 一鍵還原備份資料
  async function restoreBackup(importedEntries: CaloEntry[], importedTarget: number) {
    setEntries(importedEntries);
    setTargetCalories(importedTarget);

    try {
      await Promise.all([
        set(ALL_ENTRIES_KEY, importedEntries),
        set(TARGET_STORAGE_KEY, importedTarget),
      ]);
    } catch (error) {
      console.error("還原寫入 IndexedDB 失敗", error);
    }
  }

  const value: CaloContextValue = {
    entries,
    targetCalories,
    hasMounted,
    addEntry,
    deleteEntry,
    updateTargetCalories,
    exportBackup,
    restoreBackup,
  };

  return <CaloContext.Provider value={value}>{children}</CaloContext.Provider>;
}

export function useCalo(): CaloContextValue {
  const context = useContext(CaloContext);
  if (!context) {
    throw new Error("useCalo 必須在 CaloProvider 內部使用");
  }
  return context;
}
