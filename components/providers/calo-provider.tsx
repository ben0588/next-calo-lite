"use client";

import { createContext, useContext, useEffect, useState, useMemo, ReactNode } from "react";
import { get, set } from "idb-keyval";
import { UserProfile } from "@/lib/tdee";
import {
  BodyMetricEntry,
  BodyMetricsSettings,
  DEFAULT_BODY_METRICS_SETTINGS,
  generateMetricId,
} from "@/lib/body-metrics";

export type { BodyMetricEntry, BodyMetricsSettings };

export interface CaloEntry {
  id: string;
  name: string;
  calories: number;
  protein?: number;
  createdAt: number;
  updatedAt?: number;
  deletedAt?: number;
}

interface BackupPayload {
  version: number;
  exportedAt: number;
  targetCalories: number;
  entries: CaloEntry[];
  userProfile?: UserProfile;
  metrics?: BodyMetricEntry[];
  metricSettings?: BodyMetricsSettings;
}

interface CaloContextValue {
  entries: CaloEntry[];
  targetCalories: number;
  userProfile: UserProfile | null;
  metrics: BodyMetricEntry[];
  metricSettings: BodyMetricsSettings;
  hasMounted: boolean;
  addEntry: (
    name: string,
    calories: number,
    protein?: number,
    recordTimestamp?: number
  ) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
  updateTargetCalories: (newTarget: number) => Promise<void>;
  saveUserProfile: (profile: UserProfile) => Promise<void>;
  updateMetricSettings: (settings: Partial<BodyMetricsSettings>) => Promise<void>;
  saveDailyMetric: (metric: {
    date: string;
    weightKg?: number;
    waistCm?: number;
    note?: string;
  }) => Promise<void>;
  deleteDailyMetric: (date: string) => Promise<void>;
  exportBackup: () => void;
  restoreBackup: (
    importedEntries: CaloEntry[],
    importedTarget: number,
    importedProfile?: UserProfile | null,
    importedMetrics?: BodyMetricEntry[],
    importedMetricSettings?: BodyMetricsSettings | null
  ) => Promise<void>;
}

const ALL_ENTRIES_KEY = "calo_lite_all_entries";
const LEGACY_TODAY_KEY = "calo_lite_today_entries";
const TARGET_STORAGE_KEY = "calo_lite_target_calories";
const USER_PROFILE_KEY = "calo_lite_user_profile";
const BODY_METRICS_STORAGE_KEY = "calo_lite_body_metrics";
const BODY_METRICS_SETTINGS_KEY = "calo_lite_body_metrics_settings";
const DEFAULT_TARGET_CALORIES = 2000;

export const CONFIG_UPDATED_AT_KEY = "calo_lite_config_updated_at";
export const LOCAL_MUTATION_EVENT = "calo_local_mutated";

function dispatchLocalMutation() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(LOCAL_MUTATION_EVENT));
  }
}

const CaloContext = createContext<CaloContextValue | null>(null);

export function CaloProvider({ children }: { children: ReactNode }) {
  const [rawEntries, setRawEntries] = useState<CaloEntry[]>([]);
  const entries = useMemo(() => {
    return rawEntries.filter((entry) => !entry.deletedAt);
  }, [rawEntries]);
  const [targetCalories, setTargetCalories] = useState<number>(DEFAULT_TARGET_CALORIES);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [metrics, setMetrics] = useState<BodyMetricEntry[]>([]);
  const [metricSettings, setMetricSettings] = useState<BodyMetricsSettings>(DEFAULT_BODY_METRICS_SETTINGS);
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    let isCurrent = true;

    // 瀏覽器端非同步載入 IndexedDB 全量資料、目標設定、個人參數與身體指標
    async function loadData() {
      try {
        const [
          savedAll,
          savedLegacy,
          savedTarget,
          savedProfile,
          savedMetrics,
          savedSettings,
        ] = await Promise.all([
          get<CaloEntry[]>(ALL_ENTRIES_KEY),
          get<CaloEntry[]>(LEGACY_TODAY_KEY),
          get<number>(TARGET_STORAGE_KEY),
          get<UserProfile>(USER_PROFILE_KEY),
          get<BodyMetricEntry[]>(BODY_METRICS_STORAGE_KEY),
          get<BodyMetricsSettings>(BODY_METRICS_SETTINGS_KEY),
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

          setRawEntries(loadedEntries);

          if (typeof savedTarget === "number" && savedTarget >= 500 && savedTarget <= 10000) {
            setTargetCalories(savedTarget);
          }

          if (
            savedProfile &&
            typeof savedProfile === "object" &&
            (savedProfile.gender === "male" || savedProfile.gender === "female") &&
            typeof savedProfile.age === "number" &&
            typeof savedProfile.height === "number" &&
            typeof savedProfile.weight === "number" &&
            typeof savedProfile.activityLevel === "number"
          ) {
            setUserProfile(savedProfile);
          }

          if (savedMetrics && Array.isArray(savedMetrics)) {
            setMetrics(savedMetrics);
          }

          if (savedSettings && typeof savedSettings === "object") {
            setMetricSettings({
              ...DEFAULT_BODY_METRICS_SETTINGS,
              ...savedSettings,
            });
          }
        }
        // 請求瀏覽器將儲存模式設為永久保留 (Persistent Storage)
        // 防範機制說明：
        // 現代行動瀏覽器（特別是 iOS Safari / WebKit 與 Android Chrome）預設將網站 IndexedDB 視為「最佳努力 (Best-Effort)」儲存。
        // 當使用者裝置磁碟空間吃緊（如剩餘空間不足）、或依據 Safari ITP 規則時，瀏覽器可能會在背景自動執行 Storage Eviction（自動清除網站暫存）。
        // 透過呼叫 navigator.storage.persist()，可請求瀏覽器將儲存模式提升為 Persistent，
        // 確保只要使用者不主動在瀏覽器設定中清除該站紀錄，IndexedDB 飲食紀錄絕不會因系統磁碟空間吃緊而遭到無預警抹除。
        if (typeof navigator !== "undefined" && navigator.storage && navigator.storage.persist) {
          navigator.storage.persisted().then((persisted) => {
            if (!persisted) {
              navigator.storage.persist().catch((err) => {
                console.warn("申請 Persistent Storage 失敗或遭拒絕:", err);
              });
            }
          }).catch((err) => {
            console.warn("檢查 Persistent Storage 狀態失敗:", err);
          });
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

    // 監聽跨裝置雲端同步回寫事件，自動刷新全域狀態
    function handleSynced() {
      if (isCurrent) {
        loadData();
      }
    }
    if (typeof window !== "undefined") {
      window.addEventListener("calo_data_synced", handleSynced);
    }

    return function cleanup() {
      isCurrent = false;
      if (typeof window !== "undefined") {
        window.removeEventListener("calo_data_synced", handleSynced);
      }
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

  // 新增飲食紀錄（支援選填蛋白質與更新時間戳）
  async function addEntry(
    name: string,
    calories: number,
    protein?: number,
    recordTimestamp?: number
  ) {
    const now = Date.now();
    const newEntry: CaloEntry = {
      id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      calories,
      ...(typeof protein === "number" && !isNaN(protein) && protein > 0 ? { protein } : {}),
      createdAt: recordTimestamp || now,
      updatedAt: now,
    };

    const nextRawEntries = [newEntry, ...rawEntries];
    setRawEntries(nextRawEntries);

    try {
      await set(ALL_ENTRIES_KEY, nextRawEntries);
      dispatchLocalMutation();
    } catch (error) {
      console.error("寫入 IndexedDB 失敗", error);
    }
  }

  // 軟刪除單筆飲食紀錄（標記墓碑防止跨裝置復活）
  async function deleteEntry(id: string) {
    const now = Date.now();
    const nextRawEntries = rawEntries.map(function markDeleted(entry) {
      if (entry.id === id) {
        return {
          ...entry,
          deletedAt: now,
          updatedAt: now,
        };
      }
      return entry;
    });

    setRawEntries(nextRawEntries);

    try {
      await set(ALL_ENTRIES_KEY, nextRawEntries);
      dispatchLocalMutation();
    } catch (error) {
      console.error("刪除自 IndexedDB 失敗", error);
    }
  }

  // 更新每日目標熱量
  async function updateTargetCalories(newTarget: number) {
    setTargetCalories(newTarget);
    try {
      await set(TARGET_STORAGE_KEY, newTarget);
      if (typeof window !== "undefined") {
        localStorage.setItem(CONFIG_UPDATED_AT_KEY, Date.now().toString());
      }
      dispatchLocalMutation();
    } catch (error) {
      console.error("更新目標熱量失敗", error);
    }
  }

  // 儲存個人身體試算參數
  async function saveUserProfile(profile: UserProfile) {
    setUserProfile(profile);
    try {
      await set(USER_PROFILE_KEY, profile);
      if (typeof window !== "undefined") {
        localStorage.setItem(CONFIG_UPDATED_AT_KEY, Date.now().toString());
      }
      dispatchLocalMutation();
    } catch (error) {
      console.error("儲存個人身體參數失敗", error);
    }
  }

  // 更新身體指標開關與目標設定
  async function updateMetricSettings(partial: Partial<BodyMetricsSettings>) {
    const nextSettings: BodyMetricsSettings = {
      ...metricSettings,
      ...partial,
    };
    setMetricSettings(nextSettings);
    try {
      await set(BODY_METRICS_SETTINGS_KEY, nextSettings);
      if (typeof window !== "undefined") {
        localStorage.setItem(CONFIG_UPDATED_AT_KEY, Date.now().toString());
      }
      dispatchLocalMutation();
    } catch (error) {
      console.error("儲存身體指標設定失敗", error);
    }
  }

  // 儲存或更新當日身體指標（每日至多 1 筆，以 date 為 key，支援 LWW）
  async function saveDailyMetric(params: {
    date: string;
    weightKg?: number;
    waistCm?: number;
    note?: string;
  }) {
    const metricId = generateMetricId(params.date);
    const existingIndex = metrics.findIndex(function match(m) {
      return m.id === metricId || m.date === params.date;
    });

    const now = Date.now();
    let nextMetrics: BodyMetricEntry[];

    if (existingIndex >= 0) {
      const existing = metrics[existingIndex];
      const updated: BodyMetricEntry = {
        ...existing,
        weightKg: params.weightKg !== undefined ? params.weightKg : existing.weightKg,
        waistCm: params.waistCm !== undefined ? params.waistCm : existing.waistCm,
        note: params.note !== undefined ? params.note : existing.note,
        updatedAt: now,
        deletedAt: undefined, // 重新編輯時取消軟刪除
      };
      nextMetrics = [...metrics];
      nextMetrics[existingIndex] = updated;
    } else {
      const newEntry: BodyMetricEntry = {
        id: metricId,
        date: params.date,
        weightKg: params.weightKg,
        waistCm: params.waistCm,
        note: params.note,
        updatedAt: now,
      };
      nextMetrics = [newEntry, ...metrics];
    }

    // 依日期遞減排序
    nextMetrics.sort(function sortDate(a, b) {
      return b.date.localeCompare(a.date);
    });

    setMetrics(nextMetrics);

    try {
      await set(BODY_METRICS_STORAGE_KEY, nextMetrics);
      dispatchLocalMutation();
    } catch (error) {
      console.error("寫入身體指標至 IndexedDB 失敗", error);
    }
  }

  // 軟刪除指定日期的身體指標
  async function deleteDailyMetric(date: string) {
    const metricId = generateMetricId(date);
    const nextMetrics = metrics.map(function markDeleted(m) {
      if (m.id === metricId || m.date === date) {
        return { ...m, deletedAt: Date.now(), updatedAt: Date.now() };
      }
      return m;
    });

    setMetrics(nextMetrics);

    try {
      await set(BODY_METRICS_STORAGE_KEY, nextMetrics);
      dispatchLocalMutation();
    } catch (error) {
      console.error("刪除身體指標失敗", error);
    }
  }

  // 一鍵匯出備份 JSON 檔案（擴充支援身體指標與設定）
  function exportBackup() {
    const payload: BackupPayload = {
      version: 2,
      exportedAt: Date.now(),
      targetCalories,
      entries,
      userProfile: userProfile || undefined,
      metrics,
      metricSettings,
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

  // 一鍵還原備份資料（支援向後相容舊版備份無 userProfile 或 metrics 之情況）
  async function restoreBackup(
    importedEntries: CaloEntry[],
    importedTarget: number,
    importedProfile?: UserProfile | null,
    importedMetrics?: BodyMetricEntry[],
    importedMetricSettings?: BodyMetricsSettings | null
  ) {
    setRawEntries(importedEntries);
    setTargetCalories(importedTarget);
    if (importedProfile) {
      setUserProfile(importedProfile);
    }
    if (importedMetrics && Array.isArray(importedMetrics)) {
      setMetrics(importedMetrics);
    }
    if (importedMetricSettings) {
      setMetricSettings(importedMetricSettings);
    }

    try {
      const promises: Promise<void>[] = [
        set(ALL_ENTRIES_KEY, importedEntries),
        set(TARGET_STORAGE_KEY, importedTarget),
      ];
      if (importedProfile) {
        promises.push(set(USER_PROFILE_KEY, importedProfile));
      }
      if (importedMetrics && Array.isArray(importedMetrics)) {
        promises.push(set(BODY_METRICS_STORAGE_KEY, importedMetrics));
      }
      if (importedMetricSettings) {
        promises.push(set(BODY_METRICS_SETTINGS_KEY, importedMetricSettings));
      }
      await Promise.all(promises);
      if (typeof window !== "undefined") {
        localStorage.setItem(CONFIG_UPDATED_AT_KEY, Date.now().toString());
      }
      dispatchLocalMutation();
    } catch (error) {
      console.error("還原寫入 IndexedDB 失敗", error);
    }
  }

  const value: CaloContextValue = {
    entries,
    targetCalories,
    userProfile,
    metrics,
    metricSettings,
    hasMounted,
    addEntry,
    deleteEntry,
    updateTargetCalories,
    saveUserProfile,
    updateMetricSettings,
    saveDailyMetric,
    deleteDailyMetric,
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
