/**
 * 食物標籤管理與黑名單資料模型與工具函式
 */

export interface HiddenTagRecord {
  /** 正規化食物鍵值（去除首尾空白與轉為小寫，例如 '無糖豆江'、'latte'） */
  normalizedName: string;
  /** 使用者最初隱藏時的原始顯示名稱（例如 '無糖豆江'、'Latte'） */
  originalName: string;
  /** 隱藏建立時間戳記（毫秒 Date.now()） */
  hiddenAt: number;
}

/**
 * 食物標籤名稱正規化函式
 * 
 * @remarks
 * 規則：去除頭尾半形空白與全形空白（\s 與 \u3000），並將英文字母轉為小寫。
 * 確保在中文全形空白、大小寫混合時均能精確比對。
 */
export function normalizeTagName(name: string): string {
  if (!name) return "";
  return name.trim().replace(/^[\s\u3000]+|[\s\u3000]+$/g, "").toLowerCase();
}
