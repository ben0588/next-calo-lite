import "server-only";
import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

// 依據 Upstash 官方最佳實踐初始化 Redis 連線實例
const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      })
    : Redis.fromEnv();

// 滑動窗口限流器：限制單一使用者每 1 分鐘最多發起 30 次同步操作
const ratelimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(30, "1 m"),
  prefix: "ratelimit:sync",
  analytics: false,
});

/**
 * 雲端快照之後設中繼資料 (Metadata)
 */
export interface CloudSyncMeta {
  /** 使用者唯一識別碼 (OAuth sub 或 userId) */
  userId: string;
  /** 伺服器成功接收並儲存快照的毫秒時間戳記 */
  lastSyncedAt: number;
  /** 快照協定版本號 (現為 2) */
  payloadVersion: number;
  /** 壓縮後資料字串之長度 (用於監控封包體積) */
  compressedSize: number;
  /** 快照內所含之飲食條目總筆數 */
  entryCount: number;
  /** 快照內所含之身體指標紀錄總筆數 */
  metricCount: number;
}

/**
 * 存放於 Redis 鍵值庫之完整快照實體紀錄
 */
export interface CloudSyncRecord {
  /** 快照中繼資料 */
  meta: CloudSyncMeta;
  /** 由 LZ-String 演算法壓縮後之 UTF-16 編碼字串 */
  compressedPayload: string;
}

/** Redis 快照 Key 前綴 (版本 v2 隔離命名空間) */
const SNAPSHOT_KEY_PREFIX = "sync:snapshot:v2:";

/** 快照在 Redis 上的保存期限：365 天 / 1 年 (單位：秒，只要期間內有記錄即自動滾動重設) */
const SNAPSHOT_TTL_SECONDS = 60 * 60 * 24 * 365;

/**
 * 檢查指定使用者的同步請求頻率 (Rate Limiting)
 *
 * @param userId 使用者唯一識別 ID
 * @returns 包含是否允許 (success)、剩餘可用次數 (remaining)、重設時間戳 (reset) 之物件
 */
export async function checkSyncRateLimit(
  userId: string
): Promise<{ success: boolean; remaining: number; reset: number }> {
  try {
    const result = await ratelimit.limit(userId);
    return {
      success: result.success,
      remaining: result.remaining,
      reset: result.reset,
    };
  } catch (error) {
    console.error("[DAL] Ratelimit error, failing closed:", error);
    // [資安防護] 降級容錯策略改為 Fail-Closed：當 Redis 限流服務異常時「拒絕」請求，
    // 防止攻擊者故意觸發 Redis 連線問題後繞過頻率限制發動暴力攻擊或 DoS
    return { success: false, remaining: 0, reset: Date.now() + 60000 };
  }
}

/**
 * 從 Redis 讀取指定使用者的最新雲端快照
 *
 * @param userId 使用者唯一識別 ID
 * @returns 若存在則回傳 CloudSyncRecord 物件；若無任何備份則回傳 null
 * @throws 當 Redis 網路中斷或讀取失敗時拋出 "DATABASE_READ_ERROR"
 */
export async function getUserCloudSnapshot(
  userId: string
): Promise<CloudSyncRecord | null> {
  const key = `${SNAPSHOT_KEY_PREFIX}${userId}`;
  try {
    const data = await redis.get<CloudSyncRecord>(key);
    return data || null;
  } catch (error) {
    console.error(`[DAL] Failed to get snapshot for user: ${userId}`, error);
    throw new Error("DATABASE_READ_ERROR");
  }
}

/**
 * 將使用者壓縮後之快照寫入 Redis，並自動重設 365 天 (1 年) 滾動過期倒數 (TTL)
 *
 * @param userId 使用者唯一識別 ID
 * @param compressedPayload 由 lz-string 壓縮後之 UTF-16 資料字串
 * @param metaData 快照之中繼統計數據 (不包含 userId)
 * @returns 寫入完成之完整 CloudSyncMeta 物件
 * @throws 當 Redis 網路異常或寫入逾時時拋出 "DATABASE_WRITE_ERROR"
 */
export async function saveUserCloudSnapshot(
  userId: string,
  compressedPayload: string,
  metaData: Omit<CloudSyncMeta, "userId">
): Promise<CloudSyncMeta> {
  const key = `${SNAPSHOT_KEY_PREFIX}${userId}`;
  const fullMeta: CloudSyncMeta = {
    ...metaData,
    userId,
  };

  const record: CloudSyncRecord = {
    meta: fullMeta,
    compressedPayload,
  };

  try {
    await redis.set(key, record, { ex: SNAPSHOT_TTL_SECONDS });
    return fullMeta;
  } catch (error) {
    console.error(`[DAL] Failed to save snapshot for user: ${userId}`, error);
    throw new Error("DATABASE_WRITE_ERROR");
  }
}

/**
 * 徹底抹除使用者存放在 Redis 雲端的快照資料
 *
 * @remarks
 * 此操作僅刪除雲端快照，不會對使用者的瀏覽器本機 IndexedDB 產生任何影響。
 *
 * @param userId 使用者唯一識別 ID
 * @throws 當刪除執行失敗時拋出 "DATABASE_DELETE_ERROR"
 */
export async function deleteUserCloudSnapshot(userId: string): Promise<void> {
  const key = `${SNAPSHOT_KEY_PREFIX}${userId}`;
  try {
    await redis.del(key);
  } catch (error) {
    console.error(`[DAL] Failed to delete snapshot for user: ${userId}`, error);
    throw new Error("DATABASE_DELETE_ERROR");
  }
}