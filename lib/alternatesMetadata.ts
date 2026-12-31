import type { Metadata } from "next";

// 預設站點網址（支援環境變數覆寫）
const DEFAULT_SITE_URL = "https://next-calo-lite.vercel.app";

/**
 * 取得當前應用程式的標準基礎網址 (Base URL，不含結尾斜線)
 */
export function getSiteUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (envUrl && envUrl.trim() !== "") {
    return envUrl.endsWith("/") ? envUrl.slice(0, -1) : envUrl;
  }
  return DEFAULT_SITE_URL;
}

/**
 * 產生符合 next.config.ts `trailingSlash: true` 規範之完整標準網址
 * 確保 canonical、sitemap、OpenGraph 與 BreadcrumbList 100% 一致，杜絕 308 轉址扣分
 */
export function createPageUrl(path: string = "/"): string {
  const baseUrl = getSiteUrl();
  if (!path || path === "/") {
    return `${baseUrl}/`;
  }
  const withLeading = path.startsWith("/") ? path : `/${path}`;
  const withTrailing = withLeading.endsWith("/") ? withLeading : `${withLeading}/`;
  return `${baseUrl}${withTrailing}`;
}

/**
 * 建立標準規範網址 (Canonical URL) 之 Alternates Metadata
 * @param path 頁面相對路徑，例如 "/"、"/trend"、"/privacy"
 */
export function createAlternates(path: string = "/"): Metadata["alternates"] {
  return {
    canonical: createPageUrl(path),
  };
}

/**
 * 建立子頁完整 OpenGraph Metadata（防止 Next.js 淺合併洗掉全站 og-image 與 locale）
 */
export function createPageOpenGraph(params: {
  title: string;
  description: string;
  path: string;
}): Metadata["openGraph"] {
  return {
    title: params.title,
    description: params.description,
    url: createPageUrl(params.path),
    siteName: "CaloLite 輕卡日記",
    locale: "zh_TW",
    type: "website",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "CaloLite 輕卡日記 - 極簡每日飲食與熱量速記",
      },
    ],
  };
}

/**
 * 建立子頁 Twitter Card Metadata
 */
export function createPageTwitter(params: {
  title: string;
  description: string;
}): Metadata["twitter"] {
  return {
    card: "summary_large_image",
    title: params.title,
    description: params.description,
    images: ["/og-image.jpg"],
  };
}

/**
 * [資安防護] 安全序列化 JSON-LD，將 `<` 轉義為 `\u003c` 防止 `</script>` XSS 注入
 */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
