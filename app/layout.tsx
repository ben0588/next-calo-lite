import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { CaloProvider } from "@/components/providers/calo-provider";
import { SessionProvider } from "@/components/providers/session-provider";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { AuthErrorToast } from "@/components/auth/auth-error-toast";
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
  keywords: [
    "熱量計算",
    "熱量計算機",
    "卡路里紀錄",
    "飲食速記",
    "TDEE 試算",
    "BMR 基礎代謝",
    "減重日記",
    "體重紀錄",
    "腰圍測量",
    "PWA 卡路里 App",
    "輕卡日記",
    "CaloLite",
  ],
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "CaloLite",
  },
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
  // 正式上線模式：開放搜尋引擎索引與檢索
  robots: {
    index: true, // true=允許搜尋引擎索引頁面；false=禁止搜尋引擎索引 (noindex)
    follow: true, // true=允許搜尋引擎跟隨頁面內的連結；false=禁止跟隨連結 (nofollow)
    nocache: false, // true=禁止搜尋引擎暫存快取快照；false=允許快取
    googleBot: {
      index: true, // true=允許 Googlebot 索引；false=禁止 Googlebot 索引
      follow: true, // true=允許 Googlebot 追蹤連結；false=禁止追蹤
      "max-video-preview": -1, // -1=不限制影片預覽秒數
      "max-image-preview": "large", // large=允許搜尋結果顯示大尺寸預覽圖 (提高社群/搜尋 CTR)
      "max-snippet": -1, // -1=不限制搜尋結果文字摘要字數
    },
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
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "CaloLite 輕卡日記 - 極簡每日飲食與熱量速記",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "CaloLite 輕卡日記｜極簡每日飲食與熱量速記",
    description: "專為無負擔記錄打造的極簡卡路里追蹤工具，三秒快速記下日常飲食。",
    images: ["/og-image.png"],
  },
};

// Next.js 16 官方標準 Viewport 宣告：配置 interactive-widget 解決手機鍵盤推擠，並啟用 viewport-fit=cover
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  colorScheme: "light",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  // Schema.org WebApplication 與 FAQPage 結構化資料 (JSON-LD @graph)
  // 提供 Google 搜尋引擎完整的應用特徵與豐富問答結果 (Rich Snippets)，提升點擊率
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: "CaloLite 輕卡日記",
        url: siteUrl,
        description: "專為無負擔記錄打造的極簡卡路里追蹤工具，三秒快速記下日常飲食。",
        applicationCategory: "HealthApplication",
        operatingSystem: "All",
        browserRequirements: "Requires JavaScript. Requires HTML5.",
        inLanguage: "zh-TW",
        screenshot: `${siteUrl}/og-image.png`,
        featureList: [
          "極簡三秒飲食熱量速記",
          "本機優先 (Local-First) IndexedDB 離線可用",
          "支援安裝手機 PWA 獨立 App (iOS / Android 離線支援)",
          "多維度熱量趨勢 (週 / 月 / 年)",
          "身體數據 (每日體重 / 腰圍) 追蹤與走勢圖",
          "第三方快速登入與雲端備份同步",
        ],
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "TWD",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "如何將 CaloLite 安裝為手機 App (PWA)？",
            acceptedAnswer: {
              "@type": "Answer",
              text: "在 iPhone / iPad 上使用 Safari 開啟，點擊底部分享按鈕並選擇「加入主畫面」即可；在 Android 裝置上使用 Chrome 開啟，點擊偏好設定中的「安裝 CaloLite App」或瀏覽器提示即可直接加入主畫面，無網址列干擾，體驗等同原生 App。",
            },
          },
          {
            "@type": "Question",
            name: "CaloLite 是否需要註冊帳號才能使用？我的資料安全嗎？",
            acceptedAnswer: {
              "@type": "Answer",
              text: "不需要註冊即可直接使用！CaloLite 採用 Local-First 本機優先架構，所有飲食紀錄與身體數據預設 100% 儲存在您的裝置端 IndexedDB 中，訪客狀態下不會上傳任何外部伺服器。若需跨裝置同步，可自由選用 Google 或 LINE 安全登入備份，並隨時可一鍵銷毀雲端資料。",
            },
          },
          {
            "@type": "Question",
            name: "CaloLite 如何協助計算每日熱量預算與 TDEE？",
            acceptedAnswer: {
              "@type": "Answer",
              text: "系統內建以 Mifflin-St Jeor 國際科學公式為基礎的 TDEE / BMR 計算機，輸入性別、年齡、身高、體重與活動量，即可依據維持、減脂（熱量赤字 300~500 kcal）或增肌目標，一鍵將建議熱量自動套用至每日預算進度條。",
            },
          },
        ],
      },
    ],
  };

  return (
    <html
      lang="zh-TW"
      className={`${geistSans.variable} ${geistMono.variable} min-h-full w-full antialiased`}
      style={{ colorScheme: "light" }}
      suppressHydrationWarning
    >
      <head>
        {/* 注入結構化資料 JSON-LD */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            // [資安防護] 將 JSON 中的 < 轉為 Unicode 跳脫序列 (\u003c)，
            // 防止攻擊者注入 </script> 閉合標籤後植入惡意腳本 (XSS)
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />
        {/* DNS 預解析 (dns-prefetch)：預先解析使用者觸發第三方登入時之跳轉網域，縮減初次點擊連線等待時間 */}
        {/* 備註：Google Fonts (Geist) 已於 build-time 由 Next.js 16 自動自託管 (self-hosted)，無須且不應對 fonts.googleapis.com 建立無效預連線 */}
        <link rel="dns-prefetch" href="https://accounts.google.com" />
        <link rel="dns-prefetch" href="https://access.line.me" />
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

            {/* OAuth 額滿或驗證異常攔截提示 */}
            <AuthErrorToast />
          </CaloProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
