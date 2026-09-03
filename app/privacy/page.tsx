import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "隱私權政策｜CaloLite 輕卡日記",
  description: "CaloLite 恪守本機優先原則，不收集、不傳輸任何個人飲食與隱私數據。",
};

export default function PrivacyPage() {
  return (
    <div className="bg-card border border-border rounded-2xl p-6 shadow-xs flex flex-col gap-5">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <h2 className="text-lg font-bold text-foreground">
          隱私權承諾
        </h2>
        <Link
          href="/"
          className="text-xs text-primary hover:underline font-medium"
        >
          ← 返回主頁
        </Link>
      </div>

      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-foreground">
          1. 本機優先儲存 (Local-First)
        </h3>
        <p className="text-xs text-muted-foreground leading-relaxed">
          CaloLite 是一套專注於個人速記的極簡工具。您所記錄的所有食物名稱、卡路里數值與時間戳，均直接儲存於您目前使用的瀏覽器本地端 (IndexedDB)，本服務無遠端伺服器資料庫。
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-foreground">
          2. 零追蹤與零數據上傳
        </h3>
        <p className="text-xs text-muted-foreground leading-relaxed">
          我們不使用侵入性 Cookie、不收集裝置資訊、亦不向任何第三方廣告商或雲端伺服器傳輸您的日常飲食生活數據。
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-foreground">
          3. 完整的資料掌控權
        </h3>
        <p className="text-xs text-muted-foreground leading-relaxed">
          您的數據完全屬於您個人。您可以隨時點擊右上角設定齒輪（⚙️）執行「匯出備份」下載完整的 JSON 歷史檔案，或透過瀏覽器設定隨時清除站點儲存資料。
        </p>
      </section>
    </div>
  );
}
