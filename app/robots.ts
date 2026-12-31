import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/alternatesMetadata";

/**
 * Next.js 16 官方標準 Robots.txt 動態路由生成器
 * 存取路徑：/robots.txt
 *
 * 注意：切勿 disallow "/_next/" 或 "/_next/static/"，否則會阻礙 Googlebot 下載
 * JS/CSS 進行頁面渲染與索引。
 */
export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/", // 避免外部爬蟲濫刷後端同步與驗證 API
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
