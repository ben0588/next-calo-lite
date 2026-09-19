"use client";

import { useState, useEffect, useCallback, useRef } from "react";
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
/** LocalStorage 記錄最後同步時間戳之鍵名 */
const LAST_SYNC_KEY = "calo_lite_last_synced_at";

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
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const saved = localStorage.getItem(LAST_SYNC_KEY);
      if (saved) {
        const ts = parseInt(saved, 10);
        return isNaN(ts) ? null : ts;
      }
    } catch {
      return null;
    }
    return null;
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isSyncingRef = useRef(false);
  const initialSyncedUserRef = useRef<string | null>(null);

  /**
   * 收集當前瀏覽器 IndexedDB 中的全量本機資料快照
   * @returns 封裝好的 CloudSyncPayload 實體
   */
  const getLocalSnapshot = useCallback(async (): Promise<CloudSyncPayload> => {
    const [entries, target, profile, metrics, metricSettings] = await Promise.all([
      get<SyncDietEntry[]>(ALL_ENTRIES_KEY),
      get<number>(TARGET_STORAGE_KEY),
      get<UserProfile>(USER_PROFILE_KEY),
      get<BodyMetricEntry[]>(BODY_METRICS_STORAGE_KEY),
      get<BodyMetricsSettings>(BODY_METRICS_SETTINGS_KEY),
    ]);

    return {
      version: 2,
      exportedAt: Date.now(),
      targetCalories: target || 2000,
      entries: entries || [],
      userProfile: profile || null,
      metrics: metrics || [],
      metricSettings: metricSettings || null,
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
   */
  const syncNow = useCallback(async () => {
    if (!session?.user?.id) {
      setSyncState("idle");
      return;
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
        if (!cloudData) {
          throw new Error("雲端資料解壓縮格式錯誤");
        }

        const mergeResult = mergeSnapshots(localData, cloudData);
        mergedData = mergeResult.merged;

        if (mergeResult.hasLocalChanges) {
          await Promise.all([
            set(ALL_ENTRIES_KEY, mergedData.entries),
            set(TARGET_STORAGE_KEY, mergedData.targetCalories),
            set(USER_PROFILE_KEY, mergedData.userProfile),
            set(BODY_METRICS_STORAGE_KEY, mergedData.metrics),
            set(BODY_METRICS_SETTINGS_KEY, mergedData.metricSettings),
          ]);
          // 發送廣播事件通知 CaloProvider 刷新 React 狀態
          if (typeof window !== "undefined") {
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
      setLastSyncedAt(now);
      localStorage.setItem(LAST_SYNC_KEY, now.toString());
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
   * 清除存放在雲端 Redis 的快照備份
   * @remarks 本機 IndexedDB 不受影響，清空後重設同步時間戳為 null
   */
  const clearCloudBackup = useCallback(async () => {
    if (!session?.user?.id) return;
    try {
      setSyncState("syncing");
      const res = await fetch("/api/sync", { method: "DELETE" });
      if (!res.ok) throw new Error("清空雲端快照失敗");
      setLastSyncedAt(null);
      localStorage.removeItem(LAST_SYNC_KEY);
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

  // 視窗聚焦與網路恢復時自動觸發同步檢查
  useEffect(() => {
    function handleVisibility() {
      if (document.visibilityState === "visible" && session?.user?.id) {
        syncNow();
      }
    }

    function handleOnline() {
      if (session?.user?.id) {
        syncNow();
      }
    }

    window.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("online", handleOnline);

    return () => {
      window.removeEventListener("visibilitychange", handleVisibility);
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
    /** 手動觸發即時雙向同步 */
    syncNow,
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