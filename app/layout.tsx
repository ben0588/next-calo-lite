import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { CaloProvider } from "@/components/providers/calo-provider";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CaloLite 輕卡日記｜極簡每日飲食與熱量速記",
  description: "專為無負擔記錄打造的極簡卡路里追蹤工具，三秒快速記下日常飲食。",
  icons: {
    icon: "/logo.svg",
    apple: "/apple-touch-icon.png",
  },
};

// Next.js 16 官方標準 Viewport 宣告：配置 interactive-widget 解決手機鍵盤推擠，並啟用 viewport-fit=cover
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="zh-TW"
      className={`${geistSans.variable} ${geistMono.variable} h-full w-full overflow-hidden antialiased`}
      suppressHydrationWarning
    >
      {/* App-Shell 視窗高度鎖定與 iOS 底部 Safe Area Insets 避讓 (fixed inset-0 徹底鎖定視窗防範 WKWebView 位移) */}
      <body className="fixed inset-0 w-full h-full max-h-dvh overflow-hidden bg-background text-foreground flex flex-col justify-between items-center px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] sm:py-5">
        <CaloProvider>
          {/* 全域主容器：min-h-0 允許子內容產生內部獨立垂直捲動 */}
          <div className="w-full max-w-md flex flex-col flex-1 min-h-0 gap-3">
            <div className="shrink-0">
              <Header />
            </div>

            <main className="flex-1 min-h-0 w-full overflow-hidden flex flex-col">
              {children}
            </main>
          </div>

          {/* 全域純淨 Footer：永遠固定貼在視窗最底端 */}
          <div className="w-full max-w-md shrink-0 pt-2">
            <Footer />
          </div>
        </CaloProvider>
      </body>
    </html>
  );
}
