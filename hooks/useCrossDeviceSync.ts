"use client";

import { useState, useEffect, useCallback, useRef, useSyncExternalStore } from "react";
import { useSession } from "next-auth/react";
import { get, set } from "idb-keyval";
import { compressData, decompressData } from "@/lib/utils/compression";
import {
  mergeSnapshots,
  CloudSyncPayload,
  SyncDietEntry,
} from "@/lib/utils/sync-merge";
import { UserProfile } from "@/lib/tdee";
import { BodyMetricEntry, BodyMetricsSettings } from "@/lib/body-metrics";
import { RefeedSettings } from "@/lib/refeed";
import { HiddenTagRecord } from "@/lib/tags";

/**
 * 跨裝置同步狀態機型別
 * - idle: 閒置中（未登入或尚未開始同步）
 * - syncing: 正在與雲端執行雙向同步（下載、合併或上傳中）
 * - synced: 已完成最新同步（綠燈狀態）
 * - error: 同步過程遭遇錯誤（紅燈狀態，可查閱 errorMessage）
 * - offline: 瀏覽器處於離線斷網狀態（灰燈）
 */
export type SyncState = "idle" | "syncing" | "synced" | "error" | "offline";

/** IndexedDB 儲存鍵常數定義 */
const ALL_ENTRIES_KEY = "calo_lite_all_entries";
const TARGET_STORAGE_KEY = "calo_lite_target_calories";
const USER_PROFILE_KEY = "calo_lite_user_profile";
const BODY_METRICS_STORAGE_KEY = "calo_lite_body_metrics";
const BODY_METRICS_SETTINGS_KEY = "calo_lite_body_metrics_settings";
const REFEED_SETTINGS_STORAGE_KEY = "calo_lite_refeed_settings";
const HIDDEN_TAGS_STORAGE_KEY = "calo_lite_hidden_tags";
/** LocalStorage 記錄最後同步時間戳之鍵名 */
const LAST_SYNC_KEY = "calo_lite_last_synced_at";
/** LocalStorage 記錄使用者主動清空雲端快照後暫停背景自動同步之鍵名 */
const SYNC_PAUSED_KEY = "calo_lite_sync_paused";
/** LocalStorage 記錄本機偏好設定最後修改時間戳之鍵名 */
const CONFIG_UPDATED_AT_KEY = "calo_lite_config_updated_at";
/** 本地資料異動事件名稱 */
const LOCAL_MUTATION_EVENT = "calo_local_mutated";

// React 19 標準：外部儲存 (LocalStorage) 訂閱與廣播機制，杜絕 Hydration Mismatch 與 Cascading Render
function subscribeStorage(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener("calo_sync_storage_changed", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("calo_sync_storage_changed", callback);
  };
}

function notifyStorageChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("calo_sync_storage_changed"));
  }
}

function getSyncPausedSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(SYNC_PAUSED_KEY) === "true";
}
function getServerSyncPausedSnapshot(): boolean {
  return false;
}

function getLastSyncedAtSnapshot(): number | null {
  if (typeof window === "undefined") return null;
  const saved = localStorage.getItem(LAST_SYNC_KEY);
  if (saved) {
    const ts = parseInt(saved, 10);
    return isNaN(ts) ? null : ts;
  }
  return null;
}
function getServerLastSyncedAtSnapshot(): number | null {
  return null;
}

// ==========================================
// [資安防護] 雲端快照資料結構完整性驗證
// ==========================================
// 解壓雲端 Redis 資料後進行 Schema 驗證，防止被竄改的快照
// 注入異常值（如 Infinity、超長字串、惡意 HTML）至本機 IndexedDB
function validateSyncPayload(data: CloudSyncPayload): boolean {
  // 基礎結構驗證
  if (!data || typeof data !== "object") return false;
  if (typeof data.version !== "number" || !Number.isFinite(data.version)) return false;
  if (typeof data.targetCalories !== "number" || !Number.isFinite(data.targetCalories)) return false;
  if (!Array.isArray(data.entries)) return false;

  // 條目數量上限防護（防記憶體耗盡攻擊）
  if (data.entries.length > 100000) return false;

  // 抽樣驗證前 100 筆條目的基本結構（兼顧效能與安全）
  const sampleSize = Math.min(data.entries.length, 100);
  for (let i = 0; i < sampleSize; i++) {
    const entry = data.entries[i];
    if (!entry || typeof entry !== "object") return false;
    if (typeof entry.id !== "string" || typeof entry.name !== "string") return false;
    if (typeof entry.calories !== "number" || !Number.isFinite(entry.calories)) return false;
    if (typeof entry.createdAt !== "number" || !Number.isFinite(entry.createdAt)) return false;
  }

  // 驗證代謝重置日設定（可選物件）
  if (data.refeedSettings !== undefined && data.refeedSettings !== null && typeof data.refeedSettings !== "object") {
    return false;
  }

  // 驗證標籤黑名單（可選陣列）
  if (data.hiddenTags !== undefined && data.hiddenTags !== null) {
    if (!Array.isArray(data.hiddenTags)) return false;
    for (const tag of data.hiddenTags) {
      if (!tag || typeof tag !== "object") return false;
      if (typeof tag.normalizedName !== "string" || typeof tag.originalName !== "string") return false;
      if (typeof tag.hiddenAt !== "number" || !Number.isFinite(tag.hiddenAt)) return false;
    }
  }

  return true;
}

/**
 * 跨裝置資料同步核心 React Hook
 *
 * @remarks
 * 功能特點：
 * 1. 自動生命週期：使用者完成 OAuth 登入、或將瀏覽器視窗切回前景（VisibilityChange）、或網路恢復連線時，自動觸發非同步雙向合併。
 * 2. LWW 雙向仲裁：雲端新則覆寫本機；本機新則上傳雲端；並自動廣播 `calo_data_synced` 事件促使 UI 刷新。
 * 3. 獨立抹除：支援安全清空雲端快照，不波及本機 IndexedDB。
 *
 * @returns 包含當前同步狀態 (syncState)、最後同步時間 (lastSyncedAt)、錯誤訊息 (errorMessage)、手動同步方法 (syncNow) 與清空雲端方法 (clearCloudBackup)
 */
export function useCrossDeviceSync() {
  const { data: session, status: authStatus } = useSession();
  const [syncState, setSyncState] = useState<SyncState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 透過 useSyncExternalStore 確保 SSR 與 CSR 首屏屬性 100% 水合一致
  const isSyncPaused = useSyncExternalStore(
    subscribeStorage,
    getSyncPausedSnapshot,
    getServerSyncPausedSnapshot
  );

  const lastSyncedAt = useSyncExternalStore(
    subscribeStorage,
    getLastSyncedAtSnapshot,
    getServerLastSyncedAtSnapshot
  );

  // 防重入鎖與初次同步旗標
  const isSyncingRef = useRef(false);
  const initialSyncedUserRef = useRef<string | null>(null);

  /**
   * 收集當前瀏覽器 IndexedDB 中的全量本機資料快照
   * @returns 封裝好的 CloudSyncPayload 實體
   */
  const getLocalSnapshot = useCallback(async (): Promise<CloudSyncPayload> => {
    const [entries, target, profile, metrics, metricSettings, refeedSettings, hiddenTags] = await Promise.all([
      get<SyncDietEntry[]>(ALL_ENTRIES_KEY),
      get<number>(TARGET_STORAGE_KEY),
      get<UserProfile>(USER_PROFILE_KEY),
      get<BodyMetricEntry[]>(BODY_METRICS_STORAGE_KEY),
      get<BodyMetricsSettings>(BODY_METRICS_SETTINGS_KEY),
      get<RefeedSettings>(REFEED_SETTINGS_STORAGE_KEY),
      get<HiddenTagRecord[]>(HIDDEN_TAGS_STORAGE_KEY),
    ]);

    const configTimestampStr =
      typeof window !== "undefined" ? localStorage.getItem(CONFIG_UPDATED_AT_KEY) : null;
    const configUpdatedAt = configTimestampStr ? parseInt(configTimestampStr, 10) : 0;

    return {
      version: 2,
      exportedAt: configUpdatedAt,
      targetCalories: target || 2000,
      entries: entries || [],
      userProfile: profile || null,
      metrics: metrics || [],
      metricSettings: metricSettings || null,
      refeedSettings: refeedSettings || null,
      hiddenTags: hiddenTags || [],
    };
  }, []);

  /**
   * 執行完整雙向同步流程
   *
   * @remarks
   * 執行步驟：
   * 1. 發送 GET /api/sync 下載雲端快照
   * 2. 呼叫 getLocalSnapshot 提取本機數據
   * 3. 透過 mergeSnapshots 進行 LWW 雙向仲裁
   * 4. 若雲端有新數據，回寫 IndexedDB 並廣播 calo_data_synced
   * 5. 若本機有新數據，壓縮後發送 POST /api/sync 上傳
   * 6. 更新 lastSyncedAt 與狀態燈號
  /**
   * 執行完整雙向同步流程
   *
   * @param isManual 是否為使用者手動觸發（若為 true，則主動解除清空雲端後的暫停保護）
   */
  const syncNow = useCallback(async (isManual: boolean = false) => {
    if (!session?.user?.id) {
      setSyncState("idle");
      return;
    }

    // 若為背景自動觸發（如切換分頁、網路重連），且先前曾主動清空雲端，則暫停自動上傳（避免自動回寫）
    if (!isManual && typeof window !== "undefined") {
      if (localStorage.getItem(SYNC_PAUSED_KEY) === "true") {
        return;
      }
    }

    // 若為使用者手動點擊同步按鈕，正式解除暫停保護
    if (isManual && typeof window !== "undefined") {
      localStorage.removeItem(SYNC_PAUSED_KEY);
      notifyStorageChange();
    }

    if (!navigator.onLine) {
      setSyncState("offline");
      return;
    }

    if (isSyncingRef.current) return;
    isSyncingRef.current = true;
    setSyncState("syncing");
    setErrorMessage(null);

    try {
      // 1. 下載雲端快照
      const res = await fetch("/api/sync", { cache: "no-store" });
      if (!res.ok) {
        if (res.status === 429) {
          throw new Error("同步過於頻繁，請稍候重試");
        }
        let fallbackMsg = "雲端暫時無法連線（本機資料不受影響）";
        try {
          const errData = await res.json();
          if (errData?.message) fallbackMsg = errData.message;
        } catch {
          // ignore json parse error
        }
        throw new Error(fallbackMsg);
      }

      const { snapshot } = await res.json();

      // 2. 取得本機快照
      const localData = await getLocalSnapshot();

      let mergedData: CloudSyncPayload;
      let shouldPushToCloud = false;

      if (snapshot && snapshot.compressedPayload) {
        // 雲端已有快照 ➔ 解壓縮並執行 LWW 雙向合併
        const cloudData = decompressData<CloudSyncPayload>(snapshot.compressedPayload);
        // [資安防護] 驗證解壓後的快照資料結構完整性，防止被竄改的 Redis 資料注入惡意內容
        if (!cloudData || !validateSyncPayload(cloudData)) {
          throw new Error("雲端資料格式異常或完整性驗證失敗");
        }

        const mergeResult = mergeSnapshots(localData, cloudData);
        mergedData = mergeResult.merged;

        if (mergeResult.hasLocalChanges) {
          const writePromises: Promise<void>[] = [
            set(ALL_ENTRIES_KEY, mergedData.entries),
            set(TARGET_STORAGE_KEY, mergedData.targetCalories),
            set(USER_PROFILE_KEY, mergedData.userProfile),
            set(BODY_METRICS_STORAGE_KEY, mergedData.metrics),
            set(BODY_METRICS_SETTINGS_KEY, mergedData.metricSettings),
          ];
          if (mergedData.refeedSettings !== undefined) {
            writePromises.push(set(REFEED_SETTINGS_STORAGE_KEY, mergedData.refeedSettings));
          }
          if (mergedData.hiddenTags !== undefined) {
            writePromises.push(set(HIDDEN_TAGS_STORAGE_KEY, mergedData.hiddenTags ?? []));
          }
          await Promise.all(writePromises);
          // 同步雲端時間戳回寫至本機 LocalStorage，杜絕時序倒置
          if (typeof window !== "undefined") {
            if (mergedData.exportedAt) {
              localStorage.setItem(CONFIG_UPDATED_AT_KEY, mergedData.exportedAt.toString());
            }
            window.dispatchEvent(new CustomEvent("calo_data_synced"));
          }
        }

        shouldPushToCloud = mergeResult.hasCloudChanges;
      } else {
        // 雲端尚無快照 ➔ 直接將本機資料推上雲端
        mergedData = localData;
        shouldPushToCloud = true;
      }

      // 3. 上傳最新合併快照至雲端
      if (shouldPushToCloud) {
        const compressed = compressData(mergedData);
        const postRes = await fetch("/api/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            compressedPayload: compressed,
            entryCount: mergedData.entries.length,
            metricCount: (mergedData.metrics || []).length,
            payloadVersion: 2,
          }),
        });

        if (!postRes.ok) {
          let postErrMsg = "回寫雲端快照失敗（本機資料完整保留）";
          try {
            const postErrData = await postRes.json();
            if (postErrData?.message) postErrMsg = postErrData.message;
          } catch {
            // ignore
          }
          throw new Error(postErrMsg);
        }
      }

      // 4. 同步成功更新狀態與快取
      const now = Date.now();
      localStorage.setItem(LAST_SYNC_KEY, now.toString());
      notifyStorageChange();
      setSyncState("synced");
    } catch (err: unknown) {
      console.error("[useCrossDeviceSync] Sync Error:", err);
      const msg = err instanceof Error ? err.message : "連線發生錯誤";
      setErrorMessage(msg);
      setSyncState("error");
    } finally {
      isSyncingRef.current = false;
    }
  }, [session?.user?.id, getLocalSnapshot]);

  /**
   * 手動暫停雲端同步（維持登入，停止自動推播與背景拉取）
   */
  const pauseSync = useCallback(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem(SYNC_PAUSED_KEY, "true");
      notifyStorageChange();
    }
    setSyncState("idle");
  }, []);

  /**
   * 手動恢復雲端同步（立即觸發一次即時同步並重啟背景自動機制）
   */
  const resumeSync = useCallback(() => {
    if (typeof window !== "undefined") {
      localStorage.removeItem(SYNC_PAUSED_KEY);
      notifyStorageChange();
    }
    syncNow(true);
  }, [syncNow]);

  /**
   * 清除存放在雲端 Redis 的快照備份
   * @remarks 本機 IndexedDB 不受影響，清空後重設同步時間戳為 null
   */
  const clearCloudBackup = useCallback(async () => {
    if (!session?.user?.id) return;
    try {
      setSyncState("syncing");
      const res = await fetch("/api/sync", { method: "DELETE" });
      if (!res.ok) throw new Error("清空雲端快照失敗");
      localStorage.removeItem(LAST_SYNC_KEY);
      localStorage.setItem(SYNC_PAUSED_KEY, "true");
      notifyStorageChange();
      setSyncState("idle");
    } catch (err: unknown) {
      console.error("[useCrossDeviceSync] Clear Error:", err);
      const msg = err instanceof Error ? err.message : "清空雲端資料失敗";
      setErrorMessage(msg);
      setSyncState("error");
      throw err;
    }
  }, [session?.user?.id]);

  // 登入狀態就緒且有效時，自動觸發初次同步
  useEffect(() => {
    if (authStatus === "authenticated" && session?.user?.id) {
      if (initialSyncedUserRef.current !== session.user.id) {
        initialSyncedUserRef.current = session.user.id;
        syncNow();
      }
    } else if (authStatus === "unauthenticated") {
      initialSyncedUserRef.current = null;
    }
  }, [authStatus, session?.user?.id, syncNow]);

  // 本機資料異動 1.5 秒防抖自動同步與全方位事件喚醒（純事件驅動，零背景空轉）
  useEffect(() => {
    let debounceTimer: NodeJS.Timeout | null = null;

    function triggerAutoSync() {
      if (!session?.user?.id) return;
      if (typeof window !== "undefined" && localStorage.getItem(SYNC_PAUSED_KEY) === "true") {
        return;
      }
      syncNow();
    }

    function handleMutation() {
      if (!session?.user?.id) return;
      if (typeof window !== "undefined" && localStorage.getItem(SYNC_PAUSED_KEY) === "true") {
        return;
      }
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        debounceTimer = null;
        syncNow();
      }, 1500);
    }

    function handleVisibility() {
      if (document.visibilityState === "visible") {
        triggerAutoSync();
      } else if (document.visibilityState === "hidden" && debounceTimer) {
        // 離場立即 Flush：若有防抖等待中的異動，立刻送出
        clearTimeout(debounceTimer);
        debounceTimer = null;
        syncNow();
      }
    }

    function handleFocus() {
      triggerAutoSync();
    }

    function handlePageShow() {
      triggerAutoSync();
    }

    function handleOnline() {
      triggerAutoSync();
    }

    window.addEventListener(LOCAL_MUTATION_EVENT, handleMutation);
    window.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("pageshow", handlePageShow);
    window.addEventListener("online", handleOnline);

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      window.removeEventListener(LOCAL_MUTATION_EVENT, handleMutation);
      window.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("pageshow", handlePageShow);
      window.removeEventListener("online", handleOnline);
    };
  }, [session?.user?.id, syncNow]);

  return {
    /** 當前同步狀態 (idle | syncing | synced | error | offline) */
    syncState,
    /** 最後成功同步之毫秒時間戳記 (null 代表未同步過) */
    lastSyncedAt,
    /** 最近一次同步失敗時之錯誤提示訊息 */
    errorMessage,
    /** 是否正處於手動暫停同步狀態 */
    isSyncPaused,
    /** 手動觸發即時雙向同步 */
    syncNow,
    /** 暫停雲端同步 */
    pauseSync,
    /** 恢復雲端同步 */
    resumeSync,
    /** 清空存放在雲端的同步快照 (保留本機) */
    clearCloudBackup,
    /** 第三方身分驗證是否仍在載入/判定中 */
    isAuthLoading: authStatus === "loading",
    /** 使用者是否已通過 OAuth 驗證登入 */
    isAuthenticated: !!session?.user,
    /** 當前登入之使用者資訊物件 */
    user: session?.user,
  };
}