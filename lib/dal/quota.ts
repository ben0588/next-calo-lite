import "server-only";
import { redis } from "@/lib/upstash";
import {
  notifyNewSyncUser,
  notifyQuotaRejected,
  notifyRedisError,
} from "@/lib/discord";

/** 已註冊取得雲端同步名額的用戶 Set 鍵名 */
export const REGISTERED_SET_KEY = "sync:registered_users";

/** 記錄用戶最後同步活躍時間戳記的 Sorted Set 鍵名 */
export const ACTIVE_ZSET_KEY = "sync:users:last_active";

/**
 * 原子性名額卡控 Lua 腳本
 *
 * 在 Redis 單執行緒中以 1 次 Command 完成：
 * 1. 檢查是否為既有名額用戶 (SISMEMBER) -> 回傳 1
 * 2. 檢查目前名額是否已滿 (SCARD >= maxUsers) -> 回傳 0
 * 3. 未滿額則原子性寫入 (SADD) -> 回傳 2
 */
const CLAIM_SLOT_LUA = `
local setKey = KEYS[1]
local userId = ARGV[1]
local maxUsers = tonumber(ARGV[2])

if redis.call('SISMEMBER', setKey, userId) == 1 then
  return 1
end

local currentCount = redis.call('SCARD', setKey)
if currentCount >= maxUsers then
  return 0
end

redis.call('SADD', setKey, userId)
return 2
`;

export interface QuotaCheckResult {
  allowed: boolean;
  reason?: "QUOTA_FULL" | "SYSTEM_ERROR";
}

export interface SyncCapacityInfo {
  currentCount: number;
  maxUsers: number;
  remainingSlots: number;
  isFull: boolean;
}

/**
 * 取得當前雲端同步名額容量資訊
 */
export async function getSyncCapacity(): Promise<SyncCapacityInfo> {
  const maxUsers = Number(process.env.MAX_SYNC_USERS) || 50;

  try {
    const currentCount = await redis.scard(REGISTERED_SET_KEY);
    return {
      currentCount,
      maxUsers,
      remainingSlots: Math.max(0, maxUsers - currentCount),
      isFull: currentCount >= maxUsers,
    };
  } catch (error) {
    console.error("[Quota] getSyncCapacity failed:", error);
    notifyRedisError(error, "getSyncCapacity").catch(() => {});
    return {
      currentCount: 0,
      maxUsers,
      remainingSlots: maxUsers,
      isFull: false,
    };
  }
}

/**
 * 驗證並原子性登記使用者的雲端同步名額
 *
 * @param userId 使用者唯一 ID (例如 "google_108234..." 或 "line_U123...")
 * @param provider 登入驗證來源 ("google" | "line")
 */
export async function checkAndClaimSyncSlot(
  userId: string,
  provider: string
): Promise<QuotaCheckResult> {
  const maxUsers = Number(process.env.MAX_SYNC_USERS) || 50;

  try {
    const result = (await redis.eval(
      CLAIM_SLOT_LUA,
      [REGISTERED_SET_KEY],
      [userId, maxUsers]
    )) as number;

    if (result === 1) {
      // 老用戶放行，非同步更新活躍時間戳
      redis
        .zadd(ACTIVE_ZSET_KEY, { score: Date.now(), member: userId })
        .catch(() => {});
      return { allowed: true };
    }

    if (result === 2) {
      // 新用戶成功佔位，非同步更新活躍時間戳與 Discord 通知 (不阻塞登入程序)
      redis
        .zadd(ACTIVE_ZSET_KEY, { score: Date.now(), member: userId })
        .catch(() => {});

      redis
        .scard(REGISTERED_SET_KEY)
        .then((currentCount) => {
          notifyNewSyncUser({ provider, currentCount, maxUsers }).catch(() => {});
        })
        .catch(() => {});

      return { allowed: true };
    }

    // result === 0：名額已滿
    notifyQuotaRejected({ provider, maxUsers }).catch(() => {});
    return { allowed: false, reason: "QUOTA_FULL" };
  } catch (error) {
    console.error("[Quota] checkAndClaimSyncSlot failed:", error);
    notifyRedisError(error, "checkAndClaimSyncSlot").catch(() => {});
    return { allowed: false, reason: "SYSTEM_ERROR" };
  }
}

/**
 * 釋放使用者的雲端同步名額（例如用戶手動註銷或清除雲端備份）
 */
export async function releaseSyncSlot(userId: string): Promise<boolean> {
  try {
    await redis.srem(REGISTERED_SET_KEY, userId);
    await redis.zrem(ACTIVE_ZSET_KEY, userId);
    return true;
  } catch (error) {
    console.error("[Quota] releaseSyncSlot failed:", error);
    notifyRedisError(error, "releaseSyncSlot").catch(() => {});
    return false;
  }
}
