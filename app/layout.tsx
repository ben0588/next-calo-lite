import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { CaloProvider } from "@/components/providers/calo-provider";
import { SessionProvider } from "@/components/providers/session-provider";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { getSiteUrl, createAlternates } from "@/lib/alternatesMetadata";
import { Analytics } from '@vercel/analytics/next';
import { auth } from "@/auth";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "CaloLite 輕卡日記｜極簡每日飲食與熱量速記",
    template: "%s ｜ CaloLite 輕卡日記",
  },
  description: "專為無負擔記錄打造的極簡卡路里追蹤工具，三秒快速記下日常飲食。",
  alternates: createAlternates("/"),
  icons: {
    icon: "/logo.svg",
    apple: "/apple-touch-icon.png",
  },
  authors: [
    {
      name: "ben0588",
      url: "https://github.com/ben0588",
    },
  ],
  creator: "ben0588",
  // 當前模式：禁止搜尋引擎爬蟲索引
  robots: {
      index: true, // false=禁止搜尋引擎索引
      follow: true, // false=禁止搜尋引擎跟隨鏈接
      nocache: false, // true=禁止搜尋引擎將此頁面存儲在其暫存中
  },
  openGraph: {
    title: "CaloLite 輕卡日記｜極簡每日飲食與熱量速記",
    description: "專為無負擔記錄打造的極簡卡路里追蹤工具，三秒快速記下日常飲食。",
    url: siteUrl,
    siteName: "CaloLite 輕卡日記",
    locale: "zh_TW",
    type: "website",
    images: [
      {
        url: "/logo.svg",
        width: 512,
        height: 512,
        alt: "CaloLite 輕卡日記",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "CaloLite 輕卡日記｜極簡每日飲食與熱量速記",
    description: "專為無負擔記錄打造的極簡卡路里追蹤工具，三秒快速記下日常飲食。",
    images: ["/logo.svg"],
  },
};

// Next.js 16 官方標準 Viewport 宣告：配置 interactive-widget 解決手機鍵盤推擠，並啟用 viewport-fit=cover
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  // Schema.org WebApplication 結構化資料 (JSON-LD)
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "CaloLite 輕卡日記",
    url: siteUrl,
    description: "專為無負擔記錄打造的極簡卡路里追蹤工具，三秒快速記下日常飲食。",
    applicationCategory: "HealthApplication",
    operatingSystem: "All",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "TWD",
    },
  };

  return (
    <html
      lang="zh-TW"
      className={`${geistSans.variable} ${geistMono.variable} min-h-full w-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* 注入結構化資料 JSON-LD */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      {/* 行動端標準流式 App-Shell：自然垂直捲動，支援所有手機螢幕尺寸與 iOS 底部 Safe Area Insets */}
      <body className="min-h-dvh w-full overflow-x-hidden overflow-y-auto bg-background text-foreground flex flex-col justify-between items-center px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] sm:py-5">
        <SessionProvider session={session}>
          <CaloProvider>
            {/* 全域主容器：內容超出螢幕時流暢向下滾動，不被 overflow-hidden 截斷 */}
            <div className="w-full max-w-md flex flex-col flex-1 gap-3">
              <div className="shrink-0">
                <Header />
              </div>

              <main className="flex-1 w-full flex flex-col">
                {children}
                <Analytics />
              </main>
            </div>

            {/* 全域純淨 Footer：隨內容順暢展延，底部邊距合規 */}
            <div className="w-full max-w-md shrink-0 pt-4 pb-1">
              <Footer />
            </div>
          </CaloProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
