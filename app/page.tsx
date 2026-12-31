import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { HomeClient } from "@/components/home-client";
import { PageTransition } from "@/components/ui/page-transition";
import { createPageUrl, getSiteUrl, safeJsonLd } from "@/lib/alternatesMetadata";

const HOME_FAQS = [
  {
    question: "如何將 CaloLite 安裝為手機 App (PWA)？",
    answer:
      "在 iPhone / iPad 上使用 Safari 開啟，點擊底部分享按鈕並選擇「加入主畫面」即可；在 Android 裝置上使用 Chrome 開啟，點擊偏好設定中的「安裝 CaloLite App」或瀏覽器提示即可直接加入主畫面，無網址列干擾，體驗等同原生 App。",
  },
  {
    question: "CaloLite 是否需要註冊帳號才能使用？我的資料安全嗎？",
    answer:
      "不需要註冊即可直接使用！CaloLite 採用 Local-First 本機優先架構，所有飲食紀錄與身體數據預設 100% 儲存在您的裝置端 IndexedDB 中，訪客狀態下不會上傳任何外部伺服器。若需跨裝置同步，可自由選用 Google 或 LINE 安全登入備份，並隨時可一鍵銷毀雲端資料。",
  },
  {
    question: "CaloLite 如何協助計算每日熱量預算與 TDEE？",
    answer:
      "系統內建以 Mifflin-St Jeor 國際科學公式為基礎的 TDEE / BMR 計算機，輸入性別、年齡、身高、體重與活動量，即可依據維持、減脂（熱量赤字 300~500 kcal）或增肌目標，一鍵將建議熱量自動套用至每日預算進度條。",
  },
] as const;

export default function HomePage() {
  const siteUrl = getSiteUrl();
  const homeUrl = createPageUrl("/");

  // Schema.org WebApplication 與 FAQPage 結構化資料（僅於首頁輸出，且問答內容於頁面可見以符合 Google 規範）
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: "CaloLite 輕卡日記",
        url: homeUrl,
        description:
          "專為無負擔記錄打造的極簡卡路里追蹤工具，三秒快速記下日常飲食。",
        applicationCategory: "HealthApplication",
        operatingSystem: "All",
        browserRequirements: "Requires JavaScript. Requires HTML5.",
        inLanguage: "zh-TW",
        screenshot: `${siteUrl}/og-image.jpg`,
        featureList: [
          "極簡三秒飲食熱量速記",
          "本機優先 (Local-First) IndexedDB 離線可用",
          "支援安裝手機 PWA 獨立 App (iOS / Android 離線支援)",
          "多維度熱量趨勢 (週 / 月 / 年)",
          "身體數據 (每日體重 / 腰圍) 追蹤與走勢圖",
          "代謝重置日 (Refeed Day) 週期規劃",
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
        mainEntity: HOME_FAQS.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      },
    ],
  };

  return (
    <PageTransition>
      <div className="flex flex-col gap-3 w-full flex-1">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
        />

        {/* 核心互動工作區（Client Component） */}
        <HomeClient />

        {/* SSR 可見語意說明與常見問題（預設收合不干擾 3 秒速記，同時符合 Google FAQPage 可見性規範） */}
        <section aria-label="常見問題與使用說明" className="shrink-0 pt-1">
          <details className="group bg-card border border-border rounded-2xl px-3.5 py-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
            <summary className="list-none flex items-center justify-between cursor-pointer text-xs font-medium text-muted-foreground hover:text-foreground transition-colors select-none [&::-webkit-details-marker]:hidden">
              <span>常見問題與使用說明（PWA、本機隱私、TDEE 計算）</span>
              <ChevronDown
                className="w-3.5 h-3.5 shrink-0 transition-transform duration-150 group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>

            <div className="mt-3 pt-2.5 border-t border-border/70 flex flex-col gap-3 text-xs leading-relaxed">
              <p className="text-muted-foreground">
                <strong className="text-foreground">CaloLite 輕卡日記</strong>{" "}
                是一款免註冊、本機優先（Local-First）的每日熱量與蛋白質速記工具，內建
                TDEE / BMR 科學試算、代謝重置日（Refeed Day）與週／月／年體態趨勢圖。
              </p>
              <dl className="flex flex-col gap-2.5">
                {HOME_FAQS.map((item) => (
                  <div key={item.question} className="flex flex-col gap-0.5">
                    <dt className="font-semibold text-foreground">{item.question}</dt>
                    <dd className="text-muted-foreground">{item.answer}</dd>
                  </div>
                ))}
              </dl>
              <div className="pt-1 border-t border-border/60 flex items-center justify-end">
                <Link
                  href="/tdee"
                  transitionTypes={["nav-forward"]}
                  className="text-accent font-medium hover:underline underline-offset-2"
                >
                  前往免費 TDEE / BMR 獨立計算機 →
                </Link>
              </div>
            </div>
          </details>
        </section>
      </div>
    </PageTransition>
  );
}
