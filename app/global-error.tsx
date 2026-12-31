"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // 記錄未捕獲之全域錯誤
    console.error("Global Error Caught:", error);
  }, [error]);

  function handleReload() {
    reset();
  }

  return (
    <html lang="zh-TW">
      <body className="bg-background text-foreground antialiased min-h-screen flex items-center justify-center p-4">
        <div className="bg-card border border-border rounded-2xl p-8 max-w-sm w-full shadow-[0_2px_8px_rgba(0,0,0,0.06)] flex flex-col items-center text-center gap-4">
          <span className="text-xs font-mono font-bold bg-danger/10 text-danger px-3 py-1 rounded-full border border-danger/20">
            SYSTEM ERROR
          </span>

          <div className="flex flex-col gap-1.5">
            <h2 className="text-lg font-bold text-foreground tracking-tight">
              系統發生未預期錯誤
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              應用程式在載入時遇到異常狀況，您的本地記錄已妥善保存在瀏覽器端。
            </p>
          </div>

          <button
            type="button"
            onClick={handleReload}
            className="mt-2 inline-flex items-center justify-center gap-2 w-full h-10 px-4 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition-[transform,opacity] duration-150 active:scale-95 shadow-xs cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 stroke-[1.8]" />
            <span>重新載入應用程式</span>
          </button>
        </div>
      </body>
    </html>
  );
}
