import type { MetadataRoute } from "next";
import { createPageUrl } from "@/lib/alternatesMetadata";

/**
 * Next.js 16 官方標準 Sitemap.xml 動態生成器
 * 存取路徑：/sitemap.xml
 *
 * 1. 所有網址均對齊 next.config.ts `trailingSlash: true`，避免 308 轉址。
 * 2. 使用真實內容修訂日期作為 lastModified，避免每次請求變動導致搜尋引擎忽略。
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: createPageUrl("/"),
      lastModified: new Date("2026-12-31T00:00:00.000Z"),
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: createPageUrl("/tdee"),
      lastModified: new Date("2026-12-31T00:00:00.000Z"),
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: createPageUrl("/trend"),
      lastModified: new Date("2026-12-31T00:00:00.000Z"),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: createPageUrl("/privacy"),
      lastModified: new Date("2026-10-09T00:00:00.000Z"),
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: createPageUrl("/terms"),
      lastModified: new Date("2026-10-09T00:00:00.000Z"),
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];
}
