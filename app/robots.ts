import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/alternatesMetadata";

/**
 * Next.js 16 官方標準 Robots.txt 動態路由生成器
 * 存取路徑：/robots.txt
 */
export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  // ==========================================
  // 【當前模式】：完全禁止搜尋引擎爬蟲索引（內部/私有工具模式）
  // ==========================================
  return {
    rules: {
      userAgent: "*",
      disallow: "/", // 禁止爬取所有頁面路徑
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };

  // ==========================================
  // 【未來範例】：正式上線公開模式（開放搜尋引擎索引）
  // 未來若需公開索引，將上方 return 註解，改為下方回傳即可：
  // ==========================================
  /*
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",      // 避免外部爬蟲濫刷 API
          "/_next/",    // 避免爬取 Next.js 內部 chunk 檔案
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
  */
}
