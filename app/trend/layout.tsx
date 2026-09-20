import type { Metadata } from "next";
import { createAlternates, getSiteUrl } from "@/lib/alternatesMetadata";

export const metadata: Metadata = {
  title: "多維度熱量與體態趨勢 (週 / 月 / 年)",
  description:
    "回顧週、月、年長短期飲食熱量累積、赤字盈餘分析、體重與腰圍體態走勢圖，全方位掌握減重減脂與健康進度。",
  alternates: createAlternates("/trend"),
  openGraph: {
    title: "多維度熱量與體態趨勢 (週 / 月 / 年) ｜ CaloLite 輕卡日記",
    description:
      "回顧週、月、年長短期飲食熱量累積、赤字盈餘分析、體重與腰圍體態走勢圖。",
  },
};

export default function TrendLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const siteUrl = getSiteUrl().replace(/\/$/, "");

  // Schema.org BreadcrumbList 麵包屑導航結構化資料
  // 提供 Google 搜尋結果呈現「首頁 > 多維度熱量與體態趨勢」之結構化層級路徑
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "首頁",
        item: siteUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "多維度熱量與體態趨勢",
        item: `${siteUrl}/trend`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {children}
    </>
  );
}
