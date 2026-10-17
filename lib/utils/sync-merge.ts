import { UserProfile } from "@/lib/tdee";
import { BodyMetricEntry, BodyMetricsSettings } from "@/lib/body-metrics";
import { RefeedSettings } from "@/lib/refeed";
import { HiddenTagRecord } from "@/lib/tags";

/**
 * 跨裝置同步用之單筆飲食項目模型
 */
export interface SyncDietEntry {
  /** 條目唯一識別碼 (UUID 或 timestamp string) */
  id: string;
  /** 食物或餐點名稱 (例如：雞胸肉便當) */
  name: string;
  /** 攝取熱量數值 (單位：kcal 大卡，正整數) */
  calories: number;
  /** 蛋白質克數 (單位：g 公克，選填，精確至小數點後 1 位) */
  protein?: number;
  /** 建立時間戳記 (單位：毫秒毫秒數 Date.now()) */
  createdAt: number;
  /** 最後更新時間戳記 (用於 LWW 衝突仲裁，單位：毫秒) */
  updatedAt?: number;
  /** 軟刪除時間戳記 (若存在代表已刪除，作為墓碑防跨裝置復活) */
  deletedAt?: number;
}

/**
 * 完整雲端快照負載資料模型 (Payload v2)
 */
export interface CloudSyncPayload {
  /** 快照版本號 (現行為 2，支援身體指標與軟刪除) */
  version: number;
  /** 快照匯出時間戳記 (單位：毫秒毫秒數 Date.now()) */
  exportedAt: number;
  /** 每日熱量預算目標 (單位：kcal，例如 2000) */
  targetCalories: number;
  /** 全量歷史飲食項目清單 */
  entries: SyncDietEntry[];
  /** 使用者個人體態與活動量參數 (用於 TDEE 計算，可為空) */
  userProfile?: UserProfile | null;
  /** 每日身體指標紀錄 (體重與腰圍清單) */
  metrics?: BodyMetricEntry[];
  /** 身體指標追蹤開關偏好設定 (是否啟用體重/腰圍) */
  metricSettings?: BodyMetricsSettings | null;
  /** 代謝重置日策略排程偏好設定 */
  refeedSettings?: RefeedSettings | null;
  /** 食物標籤黑名單（排除推薦項目） */
  hiddenTags?: HiddenTagRecord[] | null;
}

/**
 * LWW 合併演算法執行後的仲裁結果
 */
export interface MergeResult {
  /** 合併後之最新快照資料物件 */
  merged: CloudSyncPayload;
  /** 本機是否需要依據合併結果回寫 IndexedDB (當雲端有更新的資料時為 true) */
  hasLocalChanges: boolean;
  /** 雲端是否需要將合併結果寫回 Redis (當本機有更新的資料時為 true) */
  hasCloudChanges: boolean;
}

/**
 * 取得條目的有效修改時間戳記
 * @remarks 優先採用最後修改時間 `updatedAt` 或軟刪除 `deletedAt`；若為舊版資料缺失則以建立時間 `createdAt` 代替
 * @param entry 單筆飲食紀錄項目
 * @returns 有效毫秒時間戳記
 */
function getEntryTimestamp(entry: SyncDietEntry): number {
  return Math.max(entry.deletedAt || 0, entry.updatedAt || 0, entry.createdAt || 0);
}

/**
 * 執行 LWW (Last-Write-Wins，最後寫入勝出) 雙向無損合併演算法
 *
 * @remarks
 * 演算法工作機制：
 * 1. 飲食條目 (entries)：依據 `id` 為鍵對比時間戳，較新者覆蓋舊者；保留已軟刪除之墓碑 (Tombstone) 30 天以防裝置間刪除失效。
 * 2. 身體指標 (metrics)：依據 `metric_YYYY-MM-DD` 每日一筆對比 `updatedAt` 取最新。
 * 3. 偏好設定 (targetCalories, profile, settings)：依據整包快照之 `exportedAt` 時間戳覆蓋。
 *
 * @param local 本機 IndexedDB 當前儲存之快照資料
 * @param cloud 從雲端 Redis 下載解壓縮後之快照資料
 * @returns MergeResult 物件，內含合併後快照以及本機/雲端是否需要各自持久化的布林旗標
 */
export function mergeSnapshots(
  local: CloudSyncPayload,
  cloud: CloudSyncPayload
): MergeResult {
  let hasLocalChanges = false;
  let hasCloudChanges = false;

  // 1. 合併飲食紀錄 (entries)
  const entryMap = new Map<string, SyncDietEntry>();

  // 先載入雲端項目至 Map
  for (const cloudEntry of cloud.entries || []) {
    entryMap.set(cloudEntry.id, {
      ...cloudEntry,
      updatedAt: getEntryTimestamp(cloudEntry),
    });
  }

  // 與本機項目對比時間戳 (LWW 裁決)
  for (const localEntry of local.entries || []) {
    const localEffectiveTime = getEntryTimestamp(localEntry);
    const existingCloud = entryMap.get(localEntry.id);

    if (!existingCloud) {
      // 雲端無此項目 ➔ 本機新增項，需加入並促使雲端回寫
      entryMap.set(localEntry.id, {
        ...localEntry,
        updatedAt: localEffectiveTime,
      });
      hasCloudChanges = true;
    } else {
      const cloudEffectiveTime = getEntryTimestamp(existingCloud);
      if (localEffectiveTime > cloudEffectiveTime) {
        // 本機更新較晚 ➔ 以本機內容為準，促使雲端回寫
        entryMap.set(localEntry.id, {
          ...localEntry,
          updatedAt: localEffectiveTime,
        });
        hasCloudChanges = true;
      } else if (cloudEffectiveTime > localEffectiveTime) {
        // 雲端更新較晚 ➔ 保持雲端內容，促使本機 IndexedDB 回寫更新
        hasLocalChanges = true;
      }
    }
  }

  // 檢查雲端是否有本機完全缺失之項目（例如使用者在另一台手機新增的紀錄）
  const localIdSet = new Set((local.entries || []).map((e) => e.id));
  for (const cloudEntry of cloud.entries || []) {
    if (!localIdSet.has(cloudEntry.id)) {
      hasLocalChanges = true;
      break;
    }
  }

  // 轉換 Map 為陣列，並清理已超過 30 天之軟刪除項目（避免墓碑無限制膨脹）
  const now = Date.now();
  const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
  const mergedEntries: SyncDietEntry[] = [];

  for (const item of entryMap.values()) {
    if (item.deletedAt && now - item.deletedAt > THIRTY_DAYS_MS) {
      continue;
    }
    mergedEntries.push(item);
  }

  // 跨裝置同步排序保證：依用餐記錄時間 (createdAt) 降序排序，最新紀錄置於最上方
  mergedEntries.sort(function compareCreatedAt(a, b) {
    return (b.createdAt || 0) - (a.createdAt || 0) || b.id.localeCompare(a.id);
  });

  // 2. 合併身體指標 (metrics: 每日唯一體重與腰圍)
  const metricMap = new Map<string, BodyMetricEntry>();

  for (const cloudMetric of cloud.metrics || []) {
    metricMap.set(cloudMetric.id, cloudMetric);
  }

  for (const localMetric of local.metrics || []) {
    const existingCloud = metricMap.get(localMetric.id);
    if (!existingCloud) {
      metricMap.set(localMetric.id, localMetric);
      hasCloudChanges = true;
    } else {
      if ((localMetric.updatedAt || 0) > (existingCloud.updatedAt || 0)) {
        metricMap.set(localMetric.id, localMetric);
        hasCloudChanges = true;
      } else if ((existingCloud.updatedAt || 0) > (localMetric.updatedAt || 0)) {
        hasLocalChanges = true;
      }
    }
  }

  const localMetricIdSet = new Set((local.metrics || []).map((m) => m.id));
  for (const cloudMetric of cloud.metrics || []) {
    if (!localMetricIdSet.has(cloudMetric.id)) {
      hasLocalChanges = true;
      break;
    }
  }

  const mergedMetrics: BodyMetricEntry[] = [];
  for (const metric of metricMap.values()) {
    if (metric.deletedAt && now - metric.deletedAt > THIRTY_DAYS_MS) {
      continue;
    }
    mergedMetrics.push(metric);
  }

  // 3. 合併偏好設定 (targetCalories, userProfile, metricSettings, refeedSettings, hiddenTags)
  // 依據整包快照的 exportedAt 時間戳決定新舊
  const isCloudNewerForConfig = (cloud.exportedAt || 0) > (local.exportedAt || 0);

  const mergedTargetCalories = isCloudNewerForConfig
    ? cloud.targetCalories || local.targetCalories
    : local.targetCalories || cloud.targetCalories;

  const mergedUserProfile = isCloudNewerForConfig
    ? cloud.userProfile ?? local.userProfile
    : local.userProfile ?? cloud.userProfile;

  const mergedMetricSettings = isCloudNewerForConfig
    ? cloud.metricSettings ?? local.metricSettings
    : local.metricSettings ?? cloud.metricSettings;

  const mergedRefeedSettings = isCloudNewerForConfig
    ? cloud.refeedSettings ?? local.refeedSettings
    : local.refeedSettings ?? cloud.refeedSettings;

  const mergedHiddenTags = isCloudNewerForConfig
    ? cloud.hiddenTags ?? local.hiddenTags ?? []
    : local.hiddenTags ?? cloud.hiddenTags ?? [];

  if (isCloudNewerForConfig) {
    if (
      cloud.targetCalories !== local.targetCalories ||
      JSON.stringify(cloud.userProfile) !== JSON.stringify(local.userProfile) ||
      JSON.stringify(cloud.metricSettings) !== JSON.stringify(local.metricSettings) ||
      JSON.stringify(cloud.refeedSettings) !== JSON.stringify(local.refeedSettings) ||
      JSON.stringify(cloud.hiddenTags || []) !== JSON.stringify(local.hiddenTags || [])
    ) {
      hasLocalChanges = true;
    }
  } else {
    if (
      cloud.targetCalories !== local.targetCalories ||
      JSON.stringify(cloud.userProfile) !== JSON.stringify(local.userProfile) ||
      JSON.stringify(cloud.metricSettings) !== JSON.stringify(local.metricSettings) ||
      JSON.stringify(cloud.refeedSettings) !== JSON.stringify(local.refeedSettings) ||
      JSON.stringify(cloud.hiddenTags || []) !== JSON.stringify(local.hiddenTags || [])
    ) {
      hasCloudChanges = true;
    }
  }

  const merged: CloudSyncPayload = {
    version: 2,
    exportedAt: Math.max(local.exportedAt || 0, cloud.exportedAt || 0, Date.now()),
    targetCalories: mergedTargetCalories,
    entries: mergedEntries,
    userProfile: mergedUserProfile,
    metrics: mergedMetrics,
    metricSettings: mergedMetricSettings,
    refeedSettings: mergedRefeedSettings,
    hiddenTags: mergedHiddenTags,
  };

  return {
    merged,
    hasLocalChanges,
    hasCloudChanges,
  };
}