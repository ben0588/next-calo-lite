import type { Metadata } from "next";

// 預設站點網址（支援環境變數覆寫）
const DEFAULT_SITE_URL = "https://next-calo-lite.vercel.app";

/**
 * 取得當前應用程式的標準基礎網址 (Base URL)
 */
export function getSiteUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (envUrl && envUrl.trim() !== "") {
    return envUrl.endsWith("/") ? envUrl.slice(0, -1) : envUrl;
  }
  return DEFAULT_SITE_URL;
}

/**
 * 建立標準規範網址 (Canonical URL) 之 Alternates Metadata
 * @param path 頁面相對路徑，例如 "/"、"/trend"、"/privacy"
 */
export function createAlternates(path: string = "/"): Metadata["alternates"] {
  const baseUrl = getSiteUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const canonicalUrl = normalizedPath === "/" ? baseUrl : `${baseUrl}${normalizedPath}`;

  return {
    canonical: canonicalUrl,
  };
}
