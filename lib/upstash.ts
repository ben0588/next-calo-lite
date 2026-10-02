import "server-only";
import { Redis } from "@upstash/redis";

/**
 * 依據 Upstash 官方最佳實踐初始化單例 Redis 連線實例
 * 優先使用顯式環境變數，fallback 至自動讀取 UPSTASH_REDIS_REST_URL / TOKEN
 */
export const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      })
    : Redis.fromEnv();
