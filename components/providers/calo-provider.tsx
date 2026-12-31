"use client";

import { createContext, useContext, useEffect, useState, useMemo, ReactNode } from "react";
import { get, set, clear } from "idb-keyval";
import { UserProfile, calculateTdee } from "@/lib/tdee";
import {
  BodyMetricEntry,
  BodyMetricsSettings,
  DEFAULT_BODY_METRICS_SETTINGS,
  generateMetricId,
} from "@/lib/body-metrics";

import { MealType } from "@/lib/utils/meal-time";

import {
  RefeedSettings,
  DEFAULT_REFEED_SETTINGS,
  checkIsRefeedDate,
  calculateEffectiveTarget,
  getLocalDateString,
} from "@/lib/refeed";

import { HiddenTagRecord, normalizeTagName } from "@/lib/tags";

export type { BodyMetricEntry, BodyMetricsSettings, MealType, RefeedSettings, HiddenTagRecord };

export interface CaloEntry {
  id: string;
  name: string;
  calories: number;
  protein?: number;
  createdAt: number;
  updatedAt?: number;
  deletedAt?: number;
  mealType?: MealType;
}

interface BackupPayload {
  version: number;
  exportedAt: number;
  targetCalories: number;
  entries: CaloEntry[];
  userProfile?: UserProfile;
  metrics?: BodyMetricEntry[];
  metricSettings?: BodyMetricsSettings;
  refeedSettings?: RefeedSettings;
  hiddenTags?: HiddenTagRecord[];
}

interface CaloContextValue {
  entries: CaloEntry[];
  targetCalories: number;
  userProfile: UserProfile | null;
  metrics: BodyMetricEntry[];
  metricSettings: BodyMetricsSettings;
  refeedSettings: RefeedSettings;
  hiddenTags: HiddenTagRecord[];
  hiddenTagSet: Set<string>;
  hasMounted: boolean;
  addEntry: (
    name: string,
    calories: number,
    protein?: number,
    recordTimestamp?: number,
    mealType?: MealType
  ) => Promise<void>;
  updateEntry: (
    id: string,
    updates: {
      name: string;
      calories: number;
      protein?: number;
      mealType?: MealType;
    }
  ) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
  restoreEntry: (id: string) => Promise<void>;
  updateTargetCalories: (newTarget: number) => Promise<void>;
  saveUserProfile: (profile: UserProfile) => Promise<void>;
  updateMetricSettings: (settings: Partial<BodyMetricsSettings>) => Promise<void>;
  updateRefeedSettings: (settings: Partial<RefeedSettings>) => Promise<void>;
  hideTag: (name: string) => Promise<void>;
  unhideTag: (normalizedName: string) => Promise<void>;
  checkIsRefeed: (dateStr: string) => boolean;
  getTargetForDate: (dateStr: string) => {
    target: number;
    isRefeed: boolean;
    tdeeAnchored: boolean;
  };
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
    importedMetricSettings?: BodyMetricsSettings | null,
    importedRefeedSettings?: RefeedSettings | null,
    importedHiddenTags?: HiddenTagRecord[] | null
  ) => Promise<void>;
  clearLocalData: () => Promise<void>;
}

const ALL_ENTRIES_KEY = "calo_lite_all_entries";
const LEGACY_TODAY_KEY = "calo_lite_today_entries";
const TARGET_STORAGE_KEY = "calo_lite_target_calories";
const USER_PROFILE_KEY = "calo_lite_user_profile";
const BODY_METRICS_STORAGE_KEY = "calo_lite_body_metrics";
const BODY_METRICS_SETTINGS_KEY = "calo_lite_body_metrics_settings";
const REFEED_SETTINGS_STORAGE_KEY = "calo_lite_refeed_settings";
export const HIDDEN_TAGS_STORAGE_KEY = "calo_lite_hidden_tags";
const DEFAULT_TARGET_CALORIES = 2000;

export const CONFIG_UPDATED_AT_KEY = "calo_lite_config_updated_at";
export const SYNC_PAUSED_KEY = "calo_lite_sync_paused";
export const LOCAL_MUTATION_EVENT = "calo_local_mutated";

function dispatchLocalMutation() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(LOCAL_MUTATION_EVENT));
  }
}

// ==========================================
// [資安防護] 使用者輸入消毒與長度限制
// ==========================================
// 所有使用者輸入的食物名稱在寫入 IndexedDB / 雲端同步前進行消毒，
// 移除 HTML 特殊字元並限制長度，作為 React 自動 escape 之外的縱深防禦層，
// 防止 Stored XSS 攻擊透過雲端同步傳播至其他裝置
const MAX_FOOD_NAME_LENGTH = 50;

function sanitizeFoodName(rawName: string): string {
  return rawName
    .trim()
    .slice(0, MAX_FOOD_NAME_LENGTH)
    .replace(/[<>"'&]/g, "");  // 過濾 HTML 特殊字元
}

const CaloContext = createContext<CaloContextValue | null>(null);

export function CaloProvider({ children }: { children: ReactNode }) {
  const [rawEntries, setRawEntries] = useState<CaloEntry[]>([]);
  const entries = useMemo(() => {
    return rawEntries
      .filter((entry) => !entry.deletedAt)
      .sort(function compareCreatedAt(a, b) {
        return (b.createdAt || 0) - (a.createdAt || 0) || b.id.localeCompare(a.id);
      });
  }, [rawEntries]);
  const [targetCalories, setTargetCalories] = useState<number>(DEFAULT_TARGET_CALORIES);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [metrics, setMetrics] = useState<BodyMetricEntry[]>([]);
  const [metricSettings, setMetricSettings] = useState<BodyMetricsSettings>(DEFAULT_BODY_METRICS_SETTINGS);
  const [refeedSettings, setRefeedSettings] = useState<RefeedSettings>(DEFAULT_REFEED_SETTINGS);
  const [hiddenTags, setHiddenTags] = useState<HiddenTagRecord[]>([]);
  const hiddenTagSet = useMemo(() => {
    return new Set(hiddenTags.map((t) => t.normalizedName));
  }, [hiddenTags]);
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    // 防護超時：避免特定行動瀏覽器 IndexedDB 鎖定或回應緩慢時永遠卡在載入骨架
    const mountFallbackTimer = setTimeout(() => {
      if (isCurrent) {
        setHasMounted(true);
      }
    }, 2500);

    // 瀏覽器端非同步載入 IndexedDB 全量資料、目標設定、個人參數、身體指標與標籤黑名單
    async function loadData() {
      try {
        const [
          savedAll,
          savedLegacy,
          savedTarget,
          savedProfile,
          savedMetrics,
          savedSettings,
          savedRefeed,
          savedHiddenTags,
        ] = await Promise.all([
          get<CaloEntry[]>(ALL_ENTRIES_KEY),
          get<CaloEntry[]>(LEGACY_TODAY_KEY),
          get<number>(TARGET_STORAGE_KEY),
          get<UserProfile>(USER_PROFILE_KEY),
          get<BodyMetricEntry[]>(BODY_METRICS_STORAGE_KEY),
          get<BodyMetricsSettings>(BODY_METRICS_SETTINGS_KEY),
          get<RefeedSettings>(REFEED_SETTINGS_STORAGE_KEY),
          get<HiddenTagRecord[]>(HIDDEN_TAGS_STORAGE_KEY),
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

          if (savedRefeed && typeof savedRefeed === "object") {
            setRefeedSettings({
              ...DEFAULT_REFEED_SETTINGS,
              ...savedRefeed,
            });
          }

          if (savedHiddenTags && Array.isArray(savedHiddenTags)) {
            setHiddenTags(savedHiddenTags);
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
        clearTimeout(mountFallbackTimer);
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
      clearTimeout(mountFallbackTimer);
      if (typeof window !== "undefined") {
        window.removeEventListener("calo_data_synced", handleSynced);
      }
    };
  }, []);

  // 解決 iOS Safari / Chrome 虛擬鍵盤收合時之 WebKit 殘留狀態（維持自然捲動，不強制歸零 scrollTo）
  useEffect(() => {
    const viewport = window.visualViewport;
    let lastViewportHeight = viewport ? viewport.height : window.innerHeight;

    function handleViewportResize() {
      if (!viewport) return;
      const currentHeight = viewport.height;
      // 當可視高度顯著增加超過 100px（代表虛擬鍵盤已退下）
      if (currentHeight > lastViewportHeight + 100) {
        // iOS Chrome 縮小鍵盤時主動解除焦點，避免殘留輸入游標
        const active = document.activeElement;
        if (
          active instanceof HTMLInputElement ||
          active instanceof HTMLTextAreaElement ||
          active instanceof HTMLSelectElement
        ) {
          active.blur();
        }
      }
      lastViewportHeight = currentHeight;
    }

    if (viewport) {
      viewport.addEventListener("resize", handleViewportResize);
    }

    return function cleanup() {
      if (viewport) {
        viewport.removeEventListener("resize", handleViewportResize);
      }
    };
  }, []);

  // 新增飲食紀錄（支援選填蛋白質、更新時間戳與餐別）
  async function addEntry(
    name: string,
    calories: number,
    protein?: number,
    recordTimestamp?: number,
    mealType?: MealType
  ) {
    const now = Date.now();
    const newEntry: CaloEntry = {
      id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
      name: sanitizeFoodName(name),  // [資安] 消毒後寫入
      calories,
      ...(typeof protein === "number" && !isNaN(protein) && protein > 0 ? { protein } : {}),
      ...(mealType ? { mealType } : {}),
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

  // 更新單筆飲食紀錄（支援行內編輯名稱、熱量、蛋白質與餐別）
  async function updateEntry(
    id: string,
    updates: {
      name: string;
      calories: number;
      protein?: number;
      mealType?: MealType;
    }
  ) {
    const now = Date.now();
    const sanitizedName = sanitizeFoodName(updates.name);
    if (!sanitizedName) return;

    const nextRawEntries = rawEntries.map(function patchEntry(entry) {
      if (entry.id === id) {
        const next: CaloEntry = {
          ...entry,
          name: sanitizedName,
          calories: updates.calories,
          mealType: updates.mealType ?? entry.mealType,
          updatedAt: now,
        };
        if (typeof updates.protein === "number" && !isNaN(updates.protein) && updates.protein > 0) {
          next.protein = updates.protein;
        } else {
          delete next.protein;
        }
        return next;
      }
      return entry;
    });

    setRawEntries(nextRawEntries);

    try {
      await set(ALL_ENTRIES_KEY, nextRawEntries);
      dispatchLocalMutation();
    } catch (error) {
      console.error("更新 IndexedDB 紀錄失敗", error);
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

  // 復原剛軟刪除之單筆飲食紀錄（支援 5 秒 Undo Toast）
  async function restoreEntry(id: string) {
    const now = Date.now();
    const nextRawEntries = rawEntries.map(function clearDeleted(entry) {
      if (entry.id === id) {
        const restored: CaloEntry = { ...entry, updatedAt: now };
        delete restored.deletedAt;
        return restored;
      }
      return entry;
    });

    setRawEntries(nextRawEntries);

    try {
      await set(ALL_ENTRIES_KEY, nextRawEntries);
      dispatchLocalMutation();
    } catch (error) {
      console.error("復原 IndexedDB 紀錄失敗", error);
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

  // 更新代謝重置日 (Refeed Day) 設定
  async function updateRefeedSettings(partial: Partial<RefeedSettings>) {
    const nextSettings: RefeedSettings = {
      ...refeedSettings,
      ...partial,
      startDate: partial.startDate !== undefined ? partial.startDate : (refeedSettings.startDate || getLocalDateString()),
    };
    setRefeedSettings(nextSettings);
    try {
      await set(REFEED_SETTINGS_STORAGE_KEY, nextSettings);
      if (typeof window !== "undefined") {
        localStorage.setItem(CONFIG_UPDATED_AT_KEY, Date.now().toString());
      }
      dispatchLocalMutation();
    } catch (error) {
      console.error("儲存代謝重置日設定失敗", error);
    }
  }

  // 判斷指定日期是否為代謝重置日
  function checkIsRefeed(dateStr: string): boolean {
    return checkIsRefeedDate(dateStr, refeedSettings);
  }

  // 取得指定日期的目標熱量（若為重置日自動套用 TDEE 智慧安全錨定）
  function getTargetForDate(dateStr: string) {
    const computedTdee = userProfile ? calculateTdee(userProfile)?.tdee : undefined;
    return calculateEffectiveTarget(
      dateStr,
      targetCalories,
      computedTdee,
      refeedSettings
    );
  }

  // 隱藏特定標籤（加入黑名單排除推薦，不影響歷史流水帳與熱量統計）
  async function hideTag(name: string): Promise<void> {
    const normalized = normalizeTagName(name);
    if (!normalized) return;

    const newRecord: HiddenTagRecord = {
      normalizedName: normalized,
      originalName: name.trim(),
      hiddenAt: Date.now(),
    };

    setHiddenTags((prev) => {
      const filtered = prev.filter((t) => t.normalizedName !== normalized);
      return [newRecord, ...filtered];
    });

    try {
      const prevList = (await get<HiddenTagRecord[]>(HIDDEN_TAGS_STORAGE_KEY)) || [];
      const updatedList = [newRecord, ...prevList.filter((t) => t.normalizedName !== normalized)];
      await set(HIDDEN_TAGS_STORAGE_KEY, updatedList);
      if (typeof window !== "undefined") {
        localStorage.setItem(CONFIG_UPDATED_AT_KEY, Date.now().toString());
      }
      dispatchLocalMutation();
    } catch (err) {
      console.error("隱藏標籤寫入 IndexedDB 失敗:", err);
    }
  }

  // 取消隱藏標籤（自黑名單移除，恢復常用推薦資格）
  async function unhideTag(normalizedName: string): Promise<void> {
    const targetKey = normalizeTagName(normalizedName);
    if (!targetKey) return;

    setHiddenTags((prev) => prev.filter((t) => t.normalizedName !== targetKey));

    try {
      const prevList = (await get<HiddenTagRecord[]>(HIDDEN_TAGS_STORAGE_KEY)) || [];
      const updatedList = prevList.filter((t) => t.normalizedName !== targetKey);
      await set(HIDDEN_TAGS_STORAGE_KEY, updatedList);
      if (typeof window !== "undefined") {
        localStorage.setItem(CONFIG_UPDATED_AT_KEY, Date.now().toString());
      }
      dispatchLocalMutation();
    } catch (err) {
      console.error("取消隱藏標籤寫入 IndexedDB 失敗:", err);
    }
  }

  // 一鍵匯出備份 JSON 檔案（擴充支援代謝重置日設定與標籤黑名單）
  function exportBackup() {
    const payload: BackupPayload = {
      version: 2,
      exportedAt: Date.now(),
      targetCalories,
      entries,
      userProfile: userProfile || undefined,
      metrics,
      metricSettings,
      refeedSettings,
      hiddenTags,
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

  // 一鍵還原備份資料（支援向後相容舊版備份無 userProfile、metrics、refeed 或 hiddenTags 之情況）
  async function restoreBackup(
    importedEntries: CaloEntry[],
    importedTarget: number,
    importedProfile?: UserProfile | null,
    importedMetrics?: BodyMetricEntry[],
    importedMetricSettings?: BodyMetricsSettings | null,
    importedRefeedSettings?: RefeedSettings | null,
    importedHiddenTags?: HiddenTagRecord[] | null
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
    if (importedRefeedSettings) {
      setRefeedSettings(importedRefeedSettings);
    }
    if (importedHiddenTags && Array.isArray(importedHiddenTags)) {
      setHiddenTags(importedHiddenTags);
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
      if (importedRefeedSettings) {
        promises.push(set(REFEED_SETTINGS_STORAGE_KEY, importedRefeedSettings));
      }
      if (importedHiddenTags && Array.isArray(importedHiddenTags)) {
        promises.push(set(HIDDEN_TAGS_STORAGE_KEY, importedHiddenTags));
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

  async function clearLocalData(): Promise<void> {
    setRawEntries([]);
    setTargetCalories(DEFAULT_TARGET_CALORIES);
    setUserProfile(null);
    setMetrics([]);
    setMetricSettings(DEFAULT_BODY_METRICS_SETTINGS);
    setRefeedSettings(DEFAULT_REFEED_SETTINGS);
    setHiddenTags([]);

    try {
      await clear();
      if (typeof window !== "undefined") {
        localStorage.removeItem(CONFIG_UPDATED_AT_KEY);
        // 設定暫停保護態，防止已登入用戶的背景同步自動將雲端快照重新拉回本機
        localStorage.setItem(SYNC_PAUSED_KEY, "true");
        window.dispatchEvent(new Event("storage"));
      }
      dispatchLocalMutation();
    } catch (error) {
      console.error("清空 IndexedDB 失敗", error);
      throw error;
    }
  }

  const value: CaloContextValue = {
    entries,
    targetCalories,
    userProfile,
    metrics,
    metricSettings,
    refeedSettings,
    hiddenTags,
    hiddenTagSet,
    hasMounted,
    addEntry,
    updateEntry,
    deleteEntry,
    restoreEntry,
    updateTargetCalories,
    saveUserProfile,
    updateMetricSettings,
    updateRefeedSettings,
    hideTag,
    unhideTag,
    checkIsRefeed,
    getTargetForDate,
    saveDailyMetric,
    deleteDailyMetric,
    exportBackup,
    restoreBackup,
    clearLocalData,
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
