import "server-only";

const WEBHOOK_URL = process.env.DISCORD_ALERT_WEBHOOK_URL;

// 異常告警記憶體字典與冷卻時間（5 分鐘），防止伺服器連線中斷引發暴衝與 Discord 429
let lastErrorAlertAt = 0;
const ERROR_ALERT_COOLDOWN_MS = 5 * 60 * 1000;

/**
 * 產生文字型 ASCII 進度條
 * @example [████░░░░░░] 23 / 50 (46%)
 */
export function renderProgressBar(current: number, max: number, length = 10): string {
  const safeMax = Math.max(max, 1);
  const ratio = Math.min(Math.max(current / safeMax, 0), 1);
  const filled = Math.round(ratio * length);
  const empty = Math.max(0, length - filled);
  return `[${"█".repeat(filled)}${"░".repeat(empty)}] ${current} / ${max} (${Math.round(ratio * 100)}%)`;
}

/**
 * 發送 Discord Embed 訊息共用函式
 */
async function postToDiscord(embed: Record<string, unknown>): Promise<void> {
  if (!WEBHOOK_URL) return;

  try {
    const res = await fetch(WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        embeds: [embed],
      }),
    });

    if (!res.ok) {
      console.warn(`[DiscordWebhook] HTTP status ${res.status}: ${await res.text().catch(() => "")}`);
    }
  } catch (err) {
    console.error("[DiscordWebhook] Failed to send webhook:", err);
  }
}

/**
 * 1. 成功新增同步用戶通知 (INFO / NOTICE)
 */
export async function notifyNewSyncUser(params: {
  provider: string;
  currentCount: number;
  maxUsers: number;
}): Promise<void> {
  const { provider, currentCount, maxUsers } = params;
  const isNearlyFull = currentCount >= maxUsers * 0.9;
  const isFull = currentCount >= maxUsers;

  const title = isFull
    ? "🛑 雲端同步名額已達上限 (100%)！"
    : isNearlyFull
      ? "⚠️ 雲端同步名額即將額滿！"
      : "🎉 新用戶成功取得雲端同步名額";

  const color = isFull ? 0xef4444 : isNearlyFull ? 0xf59e0b : 0x10b981; // Red / Amber / Emerald

  const embed = {
    title,
    color,
    fields: [
      { name: "登入管道", value: `\`${provider.toUpperCase()}\``, inline: true },
      { name: "名額進度", value: `\`${renderProgressBar(currentCount, maxUsers)}\``, inline: false },
      {
        name: "剩餘空位",
        value: `${Math.max(0, maxUsers - currentCount)} 位`,
        inline: true,
      },
    ],
    footer: { text: "CaloLite 雲端同步運營監控" },
    timestamp: new Date().toISOString(),
  };

  await postToDiscord(embed);
}

/**
 * 2. 用戶因滿額被拒絕登入通知 (WARN)
 */
export async function notifyQuotaRejected(params: {
  provider: string;
  maxUsers: number;
}): Promise<void> {
  const embed = {
    title: "🚫 雲端同步額滿攔截警報",
    color: 0xef4444, // Red
    description: `有訪客嘗試透過 **${params.provider.toUpperCase()}** 登入同步，但總名額已達上限 (${params.maxUsers} 人)，已啟動原子性拒絕。`,
    fields: [
      {
        name: "建議管理行動",
        value: "若需擴充名額，請於環境變數調整 `MAX_SYNC_USERS`；或登入 Upstash Console 清理久未活躍用戶。",
        inline: false,
      },
    ],
    footer: { text: "CaloLite 雲端同步運營監控" },
    timestamp: new Date().toISOString(),
  };

  await postToDiscord(embed);
}

/**
 * 3. Redis 系統連線或配額異常警報 (CRITICAL)
 * 具備 5 分鐘冷卻保護，嚴防連線中斷引發 Webhook 暴衝與 429 封鎖
 */
export async function notifyRedisError(error: unknown, context: string): Promise<void> {
  const now = Date.now();
  if (now - lastErrorAlertAt < ERROR_ALERT_COOLDOWN_MS) {
    return; // 冷卻中，跳過通知避免被洗版
  }
  lastErrorAlertAt = now;

  const errorMessage = error instanceof Error ? error.message : String(error);

  const embed = {
    title: "🚨 【緊急】Upstash Redis 服務異常！",
    color: 0xdc2626, // Crimson Red
    description: `系統在執行 \`${context}\` 時遭遇異常，雲端同步操作可能暫時受阻。`,
    fields: [
      {
        name: "錯誤訊息",
        value: `\`\`\`${errorMessage.slice(0, 1000)}\`\`\``,
        inline: false,
      },
      {
        name: "可能原因排查",
        value: "1. Upstash 每日/每月請求指令配額已耗盡\n2. 伺服器網路連線超時\n3. REST 憑證失效或設定變更",
        inline: false,
      },
    ],
    footer: { text: "此警報具備 5 分鐘冷卻保護，避免重複轟炸" },
    timestamp: new Date().toISOString(),
  };

  await postToDiscord(embed);
}
