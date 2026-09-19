import LZString from "lz-string";

/**
 * 將任意 JavaScript 物件/陣列序列化為 JSON，並以 LZ-String UTF-16 格式進行高壓縮率編碼
 *
 * @remarks
 * 壓縮後之 UTF-16 字串通常可將 JSON 體積縮小 70%~90%，大幅降低跨裝置同步時的網路傳輸頻寬與 Redis 儲存成本。
 *
 * @typeParam T 欲壓縮之資料結構型別
 * @param data 欲壓縮之資料物件（必須能被 JSON.stringify 正常序列化）
 * @returns 壓縮後的 UTF-16 字串
 * @throws 當物件存在循環引用或序列化失敗時拋出 "COMPRESSION_FAILED" 例外
 */
export function compressData<T>(data: T): string {
  try {
    const jsonString = JSON.stringify(data);
    return LZString.compressToUTF16(jsonString);
  } catch (error) {
    console.error("[Compression] Compress failed:", error);
    throw new Error("COMPRESSION_FAILED");
  }
}

/**
 * 解壓縮 LZ-String UTF-16 格式字串，並安全反序列化為指定的泛型資料型別
 *
 * @remarks
 * 本函式具備安全例外攔截機制，若輸入之字串損毀、格式不符或為空值，將回傳 null 而不導致應用程式崩潰。
 *
 * @typeParam T 預期的解壓縮後資料結構型別
 * @param compressed 經由 compressData 產生的 UTF-16 壓縮字串
 * @returns 解壓縮後之物件；若解壓縮或 JSON 解析失敗則回傳 null
 */
export function decompressData<T>(compressed: string): T | null {
  if (!compressed) return null;
  try {
    const jsonString = LZString.decompressFromUTF16(compressed);
    if (!jsonString) return null;
    return JSON.parse(jsonString) as T;
  } catch (error) {
    console.error("[Compression] Decompress failed:", error);
    return null;
  }
}