import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { createAlternates } from "@/lib/alternatesMetadata";

export const metadata: Metadata = {
  title: "隱私權承諾",
  description: "CaloLite 恪守本機優先原則，不收集、不傳輸任何個人飲食生活與隱私數據。",
  alternates: createAlternates("/privacy"),
};

export default function PrivacyPage() {
  return (
    <div className="h-full flex flex-col gap-3 min-h-0 overflow-y-auto no-scrollbar">
      {/* 通用頂部返回導覽列 */}
      <PageHeader
        backHref="/"
        backLabel="返回紀錄"
        rightElement={
          <span className="text-3xs font-mono bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
            Local-First
          </span>
        }
      />

      {/* 隱私承諾標題卡片 */}
      <section className="shrink-0 bg-card border border-border rounded-xl p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4.5 h-4.5 text-foreground stroke-[1.8]" />
          <h2 className="text-sm font-semibold text-foreground tracking-tight">
            隱私權承諾與資料安全
          </h2>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          CaloLite 是一套秉持極簡與隱私自主的個人飲食速記工具。我們深信生活數據應完全由您個人掌控，絕不上傳任何第三方雲端。
        </p>
      </section>

      {/* 核心條款卡片列表 */}
      <div className="flex-1 flex flex-col gap-2.5 min-h-0">
        {/* 條款 1：本機優先 */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-2xs font-bold flex items-center justify-center font-mono">
              1
            </span>
            <h3 className="text-xs font-semibold text-card-foreground">
              本機優先儲存 (Local-First)
            </h3>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed pl-7">
            您記錄的所有食物名稱、卡路里數值與時間戳，均直接儲存於您目前使用的瀏覽器本地端 (IndexedDB)。本站沒有遠端伺服器資料庫，所有運算皆在您的本機裝置內完成。
          </p>
        </div>

        {/* 條款 2：隱私友善之匿名統計 (對照 Vercel Web Analytics 規範) */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-2xs font-bold flex items-center justify-center font-mono">
              2
            </span>
            <h3 className="text-xs font-semibold text-card-foreground">
              隱私友善之匿名統計 (Privacy-Friendly Analytics)
            </h3>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed pl-7">
            為了解訪客總覽次數與熱門功能以持續改善產品體驗，本站可能採用隱私友善的分析工具（如 Vercel Web Analytics）。此技術<strong>完全無 Cookie (Cookie-free)</strong>、不收集 IP 位址、不蒐集個人識別身分 (No PII)，符合歐盟 GDPR 隱私標準。您的具體飲食生活內容永遠保持 100% 私密，絕不包含在任何統計數據中。
          </p>
        </div>

        {/* 條款 3：完全掌控權 */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-2xs font-bold flex items-center justify-center font-mono">
              3
            </span>
            <h3 className="text-xs font-semibold text-card-foreground">
              完整的資料掌控權 (Data Ownership)
            </h3>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed pl-7">
            您的數據永遠屬於您。您可以隨時在主頁點擊設定按鈕執行「匯出備份」保存標準 JSON 歷史檔案，或透過清除瀏覽器快取完全銷毀本地紀錄。
          </p>
        </div>

        {/* =========================================================================
            【未來計畫預留條款】：Google Search Console 搜尋引擎與站點診斷說明
            未來若正式接入 Google Search Console 驗證公開索引時，請將下方條款註解解除啟用：
           ========================================================================= */}
        {/*
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-2xs font-bold flex items-center justify-center font-mono">
              4
            </span>
            <h3 className="text-xs font-semibold text-card-foreground">
              搜尋引擎診斷與健康監控 (Google Search Console)
            </h3>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed pl-7">
            本站使用 Google Search Console 等標準工具監控公開網站的檢索健康度、網路安全性與搜尋收錄狀態。此服務僅針對本站公開靜態網頁進行技術診斷，絕不存取、讀取或傳輸您儲存於瀏覽器本地端的任何個人飲食記錄。
          </p>
        </div>
        */}
      </div>
    </div>
  );
}
