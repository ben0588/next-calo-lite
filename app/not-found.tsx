import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center p-6 min-h-0">
      <div className="bg-card border border-border rounded-2xl p-8 max-w-sm w-full shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col items-center gap-4">
        {/* 404 標誌性幾何微徽章 */}
        <span className="text-xs font-mono font-bold bg-muted text-muted-foreground px-3 py-1 rounded-full border border-border">
          404 NOT FOUND
        </span>

        <div className="flex flex-col gap-1.5">
          <h2 className="text-lg font-bold text-foreground tracking-tight">
            找不到此頁面
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            您嘗試訪問的頁面不存在、已被移動或路徑有誤。
          </p>
        </div>

        {/* 返回首頁 CTA 按鈕：Apple HIG 墨黑圓角膠囊按鈕規範 */}
        <Link
          href="/"
          className="mt-2 inline-flex items-center justify-center gap-2 w-full h-11 px-4 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition-[transform,opacity] duration-150 active:scale-95 shadow-sm"
        >
          <ArrowLeft className="w-4 h-4 stroke-[1.8]" />
          <span>返回飲食紀錄</span>
        </Link>
      </div>
    </div>
  );
}
