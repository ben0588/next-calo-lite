import type { Metadata } from "next";
import {
  createAlternates,
  createPageOpenGraph,
  createPageTwitter,
  createPageUrl,
  safeJsonLd,
} from "@/lib/alternatesMetadata";

const TREND_TITLE = "多維度熱量與體態趨勢 (週 / 月 / 年)";
const TREND_DESCRIPTION =
  "回顧週、月、年長短期飲食熱量累積、赤字盈餘分析、體重與腰圍體態走勢圖，全方位掌握減重減脂與健康進度。";

export const metadata: Metadata = {
  title: TREND_TITLE,
  description: TREND_DESCRIPTION,
  alternates: createAlternates("/trend"),
  openGraph: createPageOpenGraph({
    title: `${TREND_TITLE} ｜ CaloLite 輕卡日記`,
    description: TREND_DESCRIPTION,
    path: "/trend",
  }),
  twitter: createPageTwitter({
    title: `${TREND_TITLE} ｜ CaloLite 輕卡日記`,
    description: TREND_DESCRIPTION,
  }),
};

export default function TrendLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Schema.org BreadcrumbList 麵包屑導航結構化資料（對齊 trailingSlash: true）
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "首頁",
        item: createPageUrl("/"),
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "多維度熱量與體態趨勢",
        item: createPageUrl("/trend"),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
      />
      <h1 className="sr-only">多維度熱量與體態趨勢分析（週 / 月 / 年）</h1>
      {children}
    </>
  );
}
