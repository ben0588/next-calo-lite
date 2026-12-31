import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, ExternalLink, Cloud, Mail, ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import {
  createAlternates,
  createPageOpenGraph,
  createPageTwitter,
  createPageUrl,
  safeJsonLd,
} from "@/lib/alternatesMetadata";

const PRIVACY_DESCRIPTION =
  "CaloLite 隱私權政策：本機優先儲存、選用雲端同步、Vercel Analytics 匿名統計，完整說明各第三方服務的資料使用方式。";

export const metadata: Metadata = {
  title: "隱私權政策",
  description: PRIVACY_DESCRIPTION,
  alternates: createAlternates("/privacy"),
  openGraph: createPageOpenGraph({
    title: "隱私權政策 ｜ CaloLite 輕卡日記",
    description: PRIVACY_DESCRIPTION,
    path: "/privacy",
  }),
  twitter: createPageTwitter({
    title: "隱私權政策 ｜ CaloLite 輕卡日記",
    description: PRIVACY_DESCRIPTION,
  }),
};

export default function PrivacyPage() {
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
        name: "隱私權政策",
        item: createPageUrl("/privacy"),
      },
    ],
  };

  return (
    <PageTransition>
      <div className="h-full flex flex-col gap-3 min-h-0 overflow-y-auto no-scrollbar">
      {/* 注入結構化資料 JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
      />
      {/* 通用頂部返回導覽列 */}
      <PageHeader
        backHref="/"
        backLabel="返回紀錄"
        rightElement={
          <span className="text-[11px] font-mono bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
            Privacy Policy
          </span>
        }
      />

      {/* 隱私承諾標題卡片 */}
      <section className="shrink-0 bg-card border border-border rounded-xl p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4.5 h-4.5 text-foreground stroke-[1.8]" aria-hidden="true" />
          <h1 className="text-sm font-semibold text-foreground tracking-tight">
            隱私權政策 (Privacy Policy)
          </h1>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          CaloLite 是一套秉持極簡與隱私自主的個人飲食速記工具。我們深信生活數據應完全由您個人掌控。本文件說明本服務涉及的所有資料收集與處理方式。
        </p>
        <p className="text-[11px] text-muted-foreground">最後更新日期：2026-10-09</p>
      </section>

      {/* 核心條款卡片列表 */}
      <div className="flex-1 flex flex-col gap-2.5 min-h-0">
        {/* 條款 1：本機優先與儲存技術 */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[11px] font-bold flex items-center justify-center font-mono">1</span>
            <h2 className="text-xs font-semibold text-card-foreground">本機優先儲存與功能性技術 (Local-First & Storage) — 預設行為</h2>
          </div>
          <div className="text-xs text-muted-foreground leading-relaxed pl-7 space-y-1.5">
            <p>
              您記錄的所有食物名稱、卡路里數值、蛋白質克數、體重與腰圍數值，均直接儲存於您目前使用的瀏覽器本地端 (IndexedDB)。<strong className="text-foreground">預設情況下，本站沒有遠端伺服器資料庫，所有運算皆在您的本機裝置內完成。</strong>
            </p>
            <p>
              若您不再需要儲存紀錄，可隨時在「偏好設定 &gt; 資料備份」中一鍵點選「<strong className="text-foreground">清空本機資料</strong>」，即可徹底抹除本機 IndexedDB 的所有紀錄，無需手動開啟瀏覽器開發人員工具 (DevTools) 即可輕鬆重置。
            </p>
            <p>
              除 IndexedDB 外，本服務僅使用少量純功能性本機技術（localStorage）保存深淺色主題偏好與介面狀態，以及必要的安全性工作階段 Cookie（維持您的登入 JWT）。<strong className="text-foreground">本站 100% 絕不使用任何用於跨站行為追蹤或商業廣告投放的第三方 Cookie。</strong>
            </p>
          </div>
        </div>

        {/* 條款 2：雲端跨裝置同步（選用） */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[11px] font-bold flex items-center justify-center font-mono">2</span>
              <h2 className="text-xs font-semibold text-card-foreground">雲端跨裝置同步（選用功能）</h2>
            </div>
            <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-mono border border-border flex items-center gap-1">
              <Cloud className="w-2.5 h-2.5" />
              Opt-in
            </span>
          </div>
          <div className="text-xs text-muted-foreground leading-relaxed pl-7 space-y-2">
            <p><strong className="text-foreground">何謂選用同步？誰需要使用？</strong><br />若您僅在單一裝置使用 CaloLite，完全不需要此功能，無需登入。此功能專為有「跨裝置（如手機與電腦）無縫同步」需求的使用者設計。</p>

            <div className="space-y-1">
              <p className="font-medium text-foreground/80">使用 Google 登入時，本服務僅取得：</p>
              <ul className="list-disc pl-4 space-y-0.5">
                <li>顯示名稱（用於個人介面識別）</li>
                <li>電子郵件地址（僅用於 Google 帳號所有權比對與身分識別，絕不主動發送未經許可之宣傳郵件）</li>
                <li>Google 帳號唯一識別碼 (sub)（用於跨裝置比對您的同步紀錄）</li>
                <li className="text-foreground/60"><strong>不索取</strong>：個人照片頭像、Gmail 郵件內容、Google Drive、日曆或任何其他 Google 私人資料</li>
              </ul>
            </div>

            <div className="space-y-1">
              <p className="font-medium text-foreground/80">使用 LINE 登入時，本服務僅取得：</p>
              <ul className="list-disc pl-4 space-y-0.5">
                <li>顯示名稱（用於個人介面識別）</li>
                <li>LINE 帳號識別碼 (userId)（用於跨裝置比對您的同步紀錄）</li>
                <li className="text-foreground/60"><strong>不索取</strong>：個人照片頭像、LINE 聊天室訊息、通話紀錄、好友清單或通訊內容</li>
              </ul>
            </div>

            <div className="space-y-1">
              <p className="font-medium text-foreground/80">雲端儲存與加密方式：</p>
              <ul className="list-disc pl-4 space-y-0.5">
                <li>您的飲食紀錄與身體指標數據以 <strong className="text-foreground">lz-string 演算法壓縮</strong>後傳輸</li>
                <li>快照儲存於 <strong className="text-foreground">安全加密雲端資料庫（位於日本東京節點）</strong>，資料不離開東亞區域</li>
                <li>傳輸全程採用 <strong className="text-foreground">TLS 加密</strong>，資料庫基礎設施符合 <strong className="text-foreground">SOC 2 Type II</strong> 國際資安合規標準</li>
                <li>您的原始帳號密碼或敏感金融資訊，<strong className="text-foreground">從不進入本系統</strong></li>
              </ul>
            </div>

            {/* Google API Services User Data Policy 合規聲明 (Google OAuth 審核必填) */}
            <div className="pt-2 border-t border-border/60 text-[11px] text-muted-foreground leading-relaxed space-y-1">
              <p>
                <strong>Google API 政策遵循聲明</strong>：CaloLite 對自 Google API 接收之資訊的使用與向任何其他應用程式的移轉，均恪遵《
                <a
                  href="https://developers.google.com/terms/api-services-user-data-policy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-foreground underline underline-offset-2 hover:text-primary transition-colors"
                >
                  Google API Services User Data Policy
                </a>
                》，包括其「有限使用 (Limited Use)」要求。本服務絕不將您的個人資訊用於訓練人工智慧模型或轉售予任何第三方廣告商。
              </p>
            </div>
          </div>
        </div>

        {/* 條款 3：匿名統計 */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[11px] font-bold flex items-center justify-center font-mono">3</span>
              <h2 className="text-xs font-semibold text-card-foreground">匿名造訪人次統計 (Privacy-Friendly Analytics)</h2>
            </div>
            <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-mono border border-border">Vercel Analytics</span>
          </div>
          <div className="text-xs text-muted-foreground leading-relaxed pl-7 space-y-1.5">
            <p>為了瞭解網站的總造訪人數與瀏覽量，我們導入了 <strong>Vercel Web Analytics</strong>。依據官方隱私與合規設計：</p>
            <ul className="list-disc pl-4 space-y-1 text-foreground/80">
              <li><strong className="text-foreground">完全無第三方 Cookie</strong>：僅依據請求特徵生成單向雜湊值 (Hash) 辨識流量。</li>
              <li><strong className="text-foreground">不記錄 IP 或個人身份</strong>：所有數據點皆為聚合統計，不與任何個人或 IP 關聯。</li>
              <li><strong className="text-foreground">24 小時自動捨棄</strong>：訪客工作階段最長僅暫存 24 小時即自動銷毀，不永久儲存。</li>
              <li><strong className="text-foreground">遵循國際隱私標準</strong>：嚴格符合 GDPR 等全球資料保護規範。</li>
            </ul>
            <p className="text-[11px] text-muted-foreground pt-0.5">您的具體飲食生活與個人數值永遠保持 100% 本機私密，絕不包含在任何統計數據中。</p>
          </div>
          <div className="pl-7 pt-2 border-t border-border/60">
            <a href="https://vercel.com/docs/analytics/privacy-policy" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-foreground underline underline-offset-2 hover:text-primary transition-colors">
              <span>查閱 Vercel Analytics 官方隱私政策</span>
              <ExternalLink className="w-3 h-3 stroke-[1.8]" />
            </a>
          </div>
        </div>

        {/* 條款 4：搜尋引擎診斷與健康監控 (Google Search Console) */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[11px] font-bold flex items-center justify-center font-mono">4</span>
            <h2 className="text-xs font-semibold text-card-foreground">搜尋引擎診斷與健康監控 (Google Search Console)</h2>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed pl-7">
            本站使用 Google Search Console 等標準工具監控公開網站的檢索健康度、網路安全性與搜尋收錄狀態。此服務僅針對本站公開靜態網頁進行技術診斷，絕不存取、讀取或傳輸您儲存於瀏覽器本地端的任何個人飲食記錄。
          </p>
        </div>

        {/* 條款 5：完整掌控權 */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[11px] font-bold flex items-center justify-center font-mono">5</span>
            <h2 className="text-xs font-semibold text-card-foreground">完整的資料掌控權 (Data Ownership)</h2>
          </div>
          <div className="text-xs text-muted-foreground leading-relaxed pl-7 space-y-1">
            <p>您的數據永遠屬於您。您可以隨時在主頁點擊設定按鈕執行「匯出備份」保存標準 JSON 歷史檔案，或於設定中點擊「<strong className="text-foreground">清空本機資料</strong>」一鍵抹除本地 IndexedDB 紀錄（亦可透過清除瀏覽器快取完成）。</p>
            <p>若您已啟用雲端同步，可在帳號選單中隨時點擊「<strong className="text-foreground">註銷並刪除雲端帳號</strong>」。系統將即刻發送指令自生產資料庫中實體抹除所有備份快照 (Immediate Hard Delete)、釋放伺服器連線名額並為您安全登出清除工作階段 Cookie，不留存任何個人雲端紀錄，本機資料仍 100% 完整保留為單機模式。</p>
          </div>
        </div>

        {/* 條款 6：第三方服務隱私政策 */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[11px] font-bold flex items-center justify-center font-mono">6</span>
            <h2 className="text-xs font-semibold text-card-foreground">第三方服務官方隱私政策</h2>
          </div>
          <div className="pl-7 space-y-2">
            <p className="text-xs text-muted-foreground">本服務涉及以下第三方平台，各平台均有其獨立的隱私政策：</p>
            <div className="space-y-1.5">
              {[
                {
                  name: "Google API Services",
                  desc: "身份驗證 OAuth 2.0",
                  href: "https://developers.google.com/terms/api-services-user-data-policy",
                  label: "User Data Policy",
                },
                {
                  name: "LINE Platform",
                  desc: "身份驗證 LINE Login",
                  href: "https://terms.line.me/line_rules?country=TW&lang=zh-Hant",
                  label: "隱私權政策 (台灣繁體中文)",
                },
                {
                  name: "雲端託管資料庫 (Tokyo Region)",
                  desc: "加密快照隔離存放（選用同步）",
                  href: "https://upstash.com/trust",
                  label: "Trust & Compliance",
                },
                {
                  name: "Vercel",
                  desc: "網站部署平台 & Analytics",
                  href: "https://vercel.com/legal/privacy-policy",
                  label: "Privacy Policy",
                },
              ].map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col sm:flex-row sm:items-center justify-between py-2 px-2.5 -mx-2 rounded-lg hover:bg-muted transition-colors group gap-1 sm:gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-card-foreground">{item.name}</p>
                    <p className="text-[11px] text-muted-foreground">{item.desc}</p>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground group-hover:text-primary transition-colors shrink-0 self-start sm:self-auto">
                    <span className="font-medium">{item.label}</span>
                    <ExternalLink className="w-3 h-3 stroke-[1.8]" />
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* 條款 7：隱私問題、未成年人保護與聯絡管道 */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[11px] font-bold flex items-center justify-center font-mono">7</span>
            <h2 className="text-xs font-semibold text-card-foreground">隱私問題、法規遵循與聯絡管道</h2>
          </div>
          <div className="text-xs text-muted-foreground leading-relaxed pl-7 space-y-2.5">
            <div className="space-y-1 bg-muted/40 p-2.5 rounded-lg border border-border/70 text-[11px]">
              <p><strong className="text-foreground">未成年人隱私保護 (Children&apos;s Privacy)</strong>：本服務面向一般大眾，不主動向未滿 13 歲（或當地法定成年年齡）之兒童收集個人資料。若監護人發現兒童誤傳資訊，請透過下方信箱聯繫，我們將即刻協助自伺服器完全移除。</p>
              <p><strong className="text-foreground">政策修訂公告 (Policy Updates)</strong>：本政策得視服務演進修訂。更新後將即時修改頁面上方之「最後更新日期」並即時生效。若您在修訂後繼續使用本服務，即代表您知悉並同意受修訂後條款約束；若不同意，可隨時停止使用並自本機清除瀏覽紀錄與快取。</p>
            </div>
            <p>
              若您對本隱私權政策、個人資料處理方式有任何疑問，或希望進一步行使個人資料查詢、閱覽、補充、更正、停止處理利用或請求抹除之權利，歡迎隨時透過專屬電子郵件與我們聯繫：
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href="mailto:energy9527z@gmail.com"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted text-foreground hover:bg-muted/80 font-mono text-xs transition border border-border"
              >
                <Mail className="w-3.5 h-3.5 text-primary stroke-[1.8]" />
                <span>energy9527z@gmail.com</span>
              </a>
            </div>
            <div className="pt-2.5 border-t border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
              <span className="text-muted-foreground">服務協議規範：</span>
              <Link
                href="/terms"
                className="font-medium text-foreground underline underline-offset-2 hover:text-primary transition-colors inline-flex items-center gap-1 group"
              >
                <span>查閱使用者服務條款 (Terms of Service)</span>
                <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform text-muted-foreground group-hover:text-primary" />
              </Link>
            </div>
          </div>
        </div>
      </div>
      </div>
    </PageTransition>
  );
}