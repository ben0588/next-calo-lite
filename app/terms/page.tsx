import type { Metadata } from "next";
import Link from "next/link";
import { ScrollText, Mail, ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import {
  createAlternates,
  createPageOpenGraph,
  createPageTwitter,
  createPageUrl,
  safeJsonLd,
} from "@/lib/alternatesMetadata";

const TERMS_DESCRIPTION =
  "CaloLite 使用者條款說明服務性質、帳號責任、跨裝置同步資料範圍，以及您的資料自主權。";

export const metadata: Metadata = {
  title: "服務條款 (Terms of Service)",
  description: TERMS_DESCRIPTION,
  alternates: createAlternates("/terms"),
  openGraph: createPageOpenGraph({
    title: "服務條款 (Terms of Service) ｜ CaloLite 輕卡日記",
    description: TERMS_DESCRIPTION,
    path: "/terms",
  }),
  twitter: createPageTwitter({
    title: "服務條款 (Terms of Service) ｜ CaloLite 輕卡日記",
    description: TERMS_DESCRIPTION,
  }),
};

export default function TermsPage() {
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
        name: "服務條款",
        item: createPageUrl("/terms"),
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
      <PageHeader
        backHref="/"
        backLabel="返回紀錄"
        rightElement={
          <span className="text-[11px] font-mono bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
            Terms of Service
          </span>
        }
      />

      <section className="shrink-0 bg-card border border-border rounded-xl p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <ScrollText className="w-4.5 h-4.5 text-foreground stroke-[1.8]" aria-hidden="true" />
          <h1 className="text-sm font-semibold text-foreground tracking-tight">
            使用者條款 (Terms of Service)
          </h1>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          歡迎使用 CaloLite (輕卡日記)。使用本服務即代表您同意以下條款。請在使用前詳閱本文件。
        </p>
        <p className="text-[11px] text-muted-foreground">最後更新日期：2026-10-09</p>
      </section>

      <div className="flex-1 flex flex-col gap-2.5 min-h-0">
        {/* 條款 1：服務性質 */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[11px] font-bold flex items-center justify-center font-mono">1</span>
            <h2 className="text-xs font-semibold text-card-foreground">服務性質與適用範圍</h2>
          </div>
          <div className="text-xs text-muted-foreground leading-relaxed pl-7 space-y-1">
            <p>CaloLite 是一套以 <strong className="text-foreground">本機優先 (Local-First)</strong> 為核心設計的個人飲食熱量記帳與身體指標追蹤工具，提供免費使用。</p>
            <p>本服務<strong className="text-foreground">不提供任何醫療建議、診斷或治療指引</strong>。所有熱量試算（TDEE / BMR）與體脂推估均為輔助參考，不得取代專業醫師、營養師或健康從業人員的意見。</p>
          </div>
        </div>

        {/* 條款 2：帳號與資料責任 */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[11px] font-bold flex items-center justify-center font-mono">2</span>
            <h2 className="text-xs font-semibold text-card-foreground">帳號與資料責任</h2>
          </div>
          <div className="text-xs text-muted-foreground leading-relaxed pl-7 space-y-1">
            <p>您使用 Google 或 LINE 帳號登入時，須確保您有權使用該帳號，並應妥善保管您的裝置與登入憑證。</p>
            <p>您記錄於本服務的所有飲食與身體指標資料均屬於您個人，CaloLite 不對您記錄資料的準確性、完整性或適當性承擔任何責任。</p>
            <p>您可隨時透過設定介面匯出 JSON 備份檔保存歷史紀錄，亦可一鍵執行「<strong className="text-foreground">清空本機資料</strong>」抹除目前裝置的所有紀錄。本服務強烈建議您在進行抹除前先行匯出備份。</p>
          </div>
        </div>

        {/* 條款 3：跨裝置同步（選用） */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[11px] font-bold flex items-center justify-center font-mono">3</span>
              <h2 className="text-xs font-semibold text-card-foreground">跨裝置同步（選用功能）</h2>
            </div>
            <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-mono border border-border">Opt-in</span>
          </div>
          <div className="text-xs text-muted-foreground leading-relaxed pl-7 space-y-1.5">
            <p>跨裝置雲端同步為<strong className="text-foreground">純選用功能</strong>。若您無多裝置同步需求，無需登入，所有資料完全保存於本機，不涉及任何雲端傳輸。</p>
            <p>當您選擇使用第三方登入（Google 或 LINE）啟用同步功能時：</p>
            <ul className="list-disc pl-4 space-y-1">
              <li>系統將取得您的<strong className="text-foreground">顯示名稱、電子郵件地址與帳號唯一識別碼 (UID / sub)</strong>，用於識別您的同步資料所有權（本服務絕不索取或儲存個人照片頭像）。</li>
              <li>您的飲食紀錄與身體指標（體重、腰圍）將以<strong className="text-foreground">加密壓縮格式</strong>傳輸至安全的雲端伺服器（位於日本東京節點）進行備份儲存。</li>
              <li>您可隨時在帳號選單中點擊「<strong className="text-foreground">註銷並刪除雲端帳號</strong>」，雲端備份快照將被徹底銷毀、同步配額名額自動釋放並為您安全登出清除登入工作階段，本機資料完整保留；若在偏好設定執行「清空本機資料」，則僅清空此裝置上的 IndexedDB 快取並暫停同步，不影響雲端資料庫。</li>
            </ul>
          </div>
        </div>

        {/* 條款 4：禁止行為 */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[11px] font-bold flex items-center justify-center font-mono">4</span>
            <h2 className="text-xs font-semibold text-card-foreground">服務使用規範（禁止行為）</h2>
          </div>
          <div className="text-xs text-muted-foreground leading-relaxed pl-7 space-y-1.5">
            <p>使用本服務時，您不得：</p>
            <ul className="list-disc pl-4 space-y-0.5 mt-1">
              <li>使用自動化工具或腳本對伺服器發起非正常的大量請求（惡意消耗伺服器額度）</li>
              <li>嘗試逆向工程、修改或破壞本服務的任何部分</li>
              <li>上傳包含惡意程式碼的備份檔案</li>
              <li>冒用他人帳號或身份進行操作</li>
            </ul>
            <p className="text-[11px] text-muted-foreground pt-0.5">
              若使用者蓄意違反上述規範，本服務有權不經事先通知，逕行暫停或終止該帳號之跨裝置同步服務，並得自雲端伺服器中清理其同步備份。
            </p>
          </div>
        </div>

        {/* 條款 5：智慧財產權 */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[11px] font-bold flex items-center justify-center font-mono">5</span>
            <h2 className="text-xs font-semibold text-card-foreground">智慧財產權</h2>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed pl-7">CaloLite 的程式碼、設計與品牌識別，均為本服務提供者所有。您記錄的個人飲食與身體指標資料的所有權歸屬您個人，本服務不主張對使用者個人資料的所有權。</p>
        </div>

        {/* 條款 6：責任限制與雲端服務免責聲明 */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[11px] font-bold flex items-center justify-center font-mono">6</span>
            <h2 className="text-xs font-semibold text-card-foreground">責任限制與服務變更（免責聲明）</h2>
          </div>
          <div className="text-xs text-muted-foreground leading-relaxed pl-7 space-y-2">
            <p>CaloLite 是由個人獨立開發與維護的免費極簡工具，所有功能均以「現狀 (AS-IS)」及「現有」基礎提供，不作任何明示或暗示的持續性、可用性或零錯誤保證。</p>
            <p>本服務之跨裝置同步功能仰賴第三方免費雲端基礎設施。若發生包括但不限於：雲端伺服器中斷、免費額度耗盡、服務異動、架構調整或不可抗力之意外事故，導致雲端資料損毀、快照遺失或無法恢復，本服務提供者不負擔任何資料復原、賠償或補償之法律責任。</p>
            <div className="bg-warning-fill/12 text-warning p-2.5 rounded-lg text-[11px] leading-relaxed border border-warning-fill/25">
              💡 <strong>重要提醒（本機優先原則）：</strong>CaloLite 採用 Local-First 架構，您的所有歷史紀錄均最先且完整儲存於您個人的瀏覽器中。為確保長期資料安全，建議您定期使用「設定 &gt; 匯出資料」功能，將記錄儲存為 JSON 備份檔妥善保存。
            </div>
            <p>我們保留隨時修改、暫停或終止本服務之權利。修訂後條款自網頁公布日起即時生效，繼續使用本服務即代表您知悉並同意受修訂後條款拘束。</p>
          </div>
        </div>

        {/* 條款 7：意見反映與友好協商 */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[11px] font-bold flex items-center justify-center font-mono">7</span>
            <h2 className="text-xs font-semibold text-card-foreground">意見反映與友好協商</h2>
          </div>
          <div className="text-xs text-muted-foreground leading-relaxed pl-7 space-y-2">
            <p>CaloLite 是由個人獨立開發與維護的免費極簡工具。若您在使用過程中有任何疑問、功能建議或反饋，我們期盼以最友善的方式，透過專屬電子郵件直接與我們交流討論。若有爭議協商不成，雙方同意以中華民國法律為準據法，並以臺灣臺北地方法院為第一審管轄法院：</p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <a
                href="mailto:energy9527z@gmail.com"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted text-foreground hover:bg-muted/80 font-mono text-xs transition border border-border"
              >
                <Mail className="w-3.5 h-3.5 text-primary stroke-[1.8]" />
                <span>energy9527z@gmail.com</span>
              </a>
            </div>
            <div className="pt-2.5 border-t border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
              <span className="text-muted-foreground">個人資料與隱私保護：</span>
              <Link
                href="/privacy"
                className="inline-flex items-center gap-1 font-medium text-foreground underline underline-offset-2 hover:text-primary transition-colors group"
              >
                <span>查閱完整隱私權政策 (Privacy Policy)</span>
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