import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ExternalLink, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { TdeePageClient } from "@/components/tdee-page-client";
import { PageTransition } from "@/components/ui/page-transition";
import { ACTIVITY_OPTIONS } from "@/lib/tdee";
import {
  createAlternates,
  createPageOpenGraph,
  createPageTwitter,
  createPageUrl,
  getSiteUrl,
  safeJsonLd,
} from "@/lib/alternatesMetadata";

const TDEE_PAGE_TITLE = "免費 TDEE & BMR 熱量與蛋白質計算機";
const TDEE_PAGE_DESCRIPTION =
  "免註冊、秒算你的基礎代謝率 (BMR)、每日總熱量消耗 (TDEE)、安全減脂熱量赤字 (-20%) 與每日蛋白質攝取克數；採用 Mifflin-St Jeor 國際科學公式，一鍵套用開始 3 秒飲食記錄。";

export const metadata: Metadata = {
  title: TDEE_PAGE_TITLE,
  description: TDEE_PAGE_DESCRIPTION,
  keywords: [
    "TDEE 計算機",
    "BMR 計算機",
    "基礎代謝率計算",
    "每日熱量計算",
    "減脂熱量赤字",
    "每日蛋白質攝取量",
    "Mifflin-St Jeor 公式",
    "CaloLite",
  ],
  alternates: createAlternates("/tdee"),
  openGraph: createPageOpenGraph({
    title: `${TDEE_PAGE_TITLE} ｜ CaloLite 輕卡日記`,
    description: TDEE_PAGE_DESCRIPTION,
    path: "/tdee",
  }),
  twitter: createPageTwitter({
    title: `${TDEE_PAGE_TITLE} ｜ CaloLite 輕卡日記`,
    description: TDEE_PAGE_DESCRIPTION,
  }),
};

const TDEE_FAQS = [
  {
    question: "BMR 跟 TDEE 差在哪裡？減脂應該看哪一個？",
    answer:
      "BMR（基礎代謝率）是完全靜臥一整天維持呼吸與器官運作所需的最低熱量；TDEE（每日總熱量消耗）則是 BMR 乘上日常活動量與運動消耗後的總需求。減脂應以 TDEE 為基準，向下扣除約 15%～20%（約 300～500 kcal）作為每日預算，同時避免長期低於 BMR。",
  },
  {
    question: "減脂期每天吃太少、低於基礎代謝 (BMR) 會怎樣？",
    answer:
      "長期攝取低於 BMR 容易引發代謝適應、疲勞、肌肉流失與後續反彈。CaloLite 預設提供安全減脂（TDEE -20%）並內建每週一次的「代謝重置日（Refeed Day）」，讓你在控制體脂的同時維持代謝彈性與心理依從性。",
  },
  {
    question: "減脂或重訓一天建議攝取多少克蛋白質？",
    answer:
      "一般成人維持健康建議約每公斤體重 1.1～1.2 g 蛋白質；若處於減脂熱量赤字或有規律阻力訓練，建議提升至每公斤體重 1.4～2.0 g，以保護瘦體重並增加飽足感。上方計算機會依據你的體重與活動強度自動推算合適區間。",
  },
] as const;

export default function TdeePage() {
  const siteUrl = getSiteUrl();
  const pageUrl = createPageUrl("/tdee");

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: "CaloLite TDEE & BMR 熱量計算機",
        url: pageUrl,
        description: TDEE_PAGE_DESCRIPTION,
        applicationCategory: "HealthApplication",
        operatingSystem: "All",
        inLanguage: "zh-TW",
        screenshot: `${siteUrl}/og-image.jpg`,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "TWD",
        },
      },
      {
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
            name: "TDEE & BMR 計算機",
            item: pageUrl,
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: TDEE_FAQS.map((item) => ({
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

      <PageHeader
        backHref="/"
        backLabel="返回紀錄"
        rightElement={
          <span className="text-[11px] font-mono bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
            TDEE / BMR
          </span>
        }
      />

      {/* 頁面專屬主標 H1（語意清晰、精準涵蓋核心關鍵字） */}
      <section className="bg-card border border-border rounded-2xl p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex flex-col gap-1.5">
        <h1 className="text-base font-bold text-foreground tracking-tight">
          TDEE &amp; BMR 每日熱量與蛋白質計算機
        </h1>
        <p className="text-xs text-muted-foreground leading-relaxed">
          輸入身高、體重、年齡與活動量，即時推估基礎代謝率（BMR）、每日總消耗（TDEE）、安全減脂熱量赤字與每日建議蛋白質，並可一鍵套用至 CaloLite 飲食日記。
        </p>
      </section>

      {/* 核心互動計算機（Client Component） */}
      <TdeePageClient />

      {/* 知識卡片 1：公式與活動量 PAL 係數對照 */}
      <section className="bg-card border border-border rounded-2xl p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex flex-col gap-2.5">
        <h2 className="text-sm font-semibold text-foreground tracking-tight">
          計算公式與活動量係數 (PAL) 說明
        </h2>
        <p className="text-xs text-muted-foreground leading-relaxed">
          本工具採用國際營養與臨床實務公認精準度最高的{" "}
          <strong className="text-foreground">Mifflin-St Jeor (1990)</strong> 公式計算
          BMR，再乘上 WHO/FAO/UNU 活動量係數（PAL）得出 TDEE：
        </p>

        <div className="bg-surface border border-border rounded-xl p-2.5 text-[11px] font-mono tabular-nums text-foreground flex flex-col gap-1">
          <span>男：BMR = 10 × 體重(kg) + 6.25 × 身高(cm) − 5 × 年齡 + 5</span>
          <span>女：BMR = 10 × 體重(kg) + 6.25 × 身高(cm) − 5 × 年齡 − 161</span>
          <span className="text-muted-foreground pt-0.5">TDEE = BMR × 活動量係數 (PAL)</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-border text-muted-foreground text-[11px]">
                <th className="py-1.5 text-left font-semibold">活動強度</th>
                <th className="py-1.5 text-left font-semibold">日常與運動頻率</th>
                <th className="py-1.5 text-right font-semibold">係數</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {ACTIVITY_OPTIONS.map((opt) => (
                <tr key={opt.value}>
                  <td className="py-1.5 font-medium text-foreground whitespace-nowrap pr-2">
                    {opt.label}
                  </td>
                  <td className="py-1.5 text-muted-foreground pr-2">{opt.description}</td>
                  <td className="py-1.5 text-right font-mono tabular-nums font-semibold text-foreground">
                    ×{opt.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="pt-2 border-t border-border/70 flex flex-wrap gap-1.5 text-[11px]">
          <a
            href="https://pubmed.ncbi.nlm.nih.gov/2305711/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-border bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          >
            <span>Mifflin-St Jeor (PubMed)</span>
            <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
          </a>
          <a
            href="https://www.ncbi.nlm.nih.gov/books/NBK231163/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-border bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          >
            <span>WHO PAL 係數</span>
            <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
          </a>
          <a
            href="https://www.hpa.gov.tw/Pages/Detail.aspx?nodeid=4248&pid=12285"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-border bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          >
            <span>衛福部國健署 DRIs</span>
            <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* 知識卡片 2：安全赤字與代謝重置日 */}
      <section className="bg-card border border-border rounded-2xl p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex flex-col gap-2">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-warning-fill shrink-0" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-foreground tracking-tight">
            減脂不復胖的關鍵：溫和赤字＋代謝重置日
          </h2>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          每累積約 <strong className="text-foreground font-mono tabular-nums">7,700 kcal</strong>{" "}
          的熱量赤字約相當於減少 1 公斤體脂。將每日赤字控制在 TDEE 的{" "}
          <strong className="text-foreground">15%～20%</strong>，搭配足夠蛋白質與每週一次的「代謝重置日（吃回 TDEE 維持熱量）」，能兼顧長期心理依從性與代謝穩定（參考 MATADOR 臨床研究）。
        </p>
      </section>

      {/* 知識卡片 3：可見 FAQ（與上方 FAQPage JSON-LD 100% 同步） */}
      <section className="bg-card border border-border rounded-2xl p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex flex-col gap-2.5">
        <h2 className="text-sm font-semibold text-foreground tracking-tight">
          TDEE 與熱量赤字常見問題
        </h2>
        <dl className="flex flex-col gap-3 text-xs leading-relaxed">
          {TDEE_FAQS.map((item) => (
            <div key={item.question} className="flex flex-col gap-1">
              <dt className="font-semibold text-foreground">{item.question}</dt>
              <dd className="text-muted-foreground">{item.answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* 底部導流 CTA */}
      <section className="bg-card border border-border rounded-2xl p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex flex-col gap-2.5 text-center">
        <p className="text-xs text-muted-foreground">
          算好每日熱量預算後，立即回到首頁用 3 秒記下今天的每一餐！
        </p>
        <Link
          href="/"
          transitionTypes={["nav-back"]}
          className="h-10 w-full bg-primary text-primary-foreground font-semibold rounded-full text-xs inline-flex items-center justify-center gap-1.5 hover:opacity-90 active:scale-[0.98] transition-[transform,opacity] duration-150 shadow-sm"
        >
          <span>前往 CaloLite 開始記錄飲食</span>
          <ArrowRight className="w-3.5 h-3.5 stroke-2" aria-hidden="true" />
        </Link>
      </section>
      </div>
    </PageTransition>
  );
}
