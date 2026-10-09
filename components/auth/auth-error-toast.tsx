"use client";

import { useEffect, useState, useTransition, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, X, ShieldCheck } from "lucide-react";

function AuthErrorToastContent() {
  const searchParams = useSearchParams();
  const rawError = searchParams.get("authError");
  const [isDismissed, setIsDismissed] = useState(false);
  const [prevError, setPrevError] = useState(rawError);
  const [, startTransition] = useTransition();

  // 當 URL 變更且出現新的錯誤時，於渲染期同步重置關閉狀態
  if (rawError !== prevError) {
    setPrevError(rawError);
    setIsDismissed(false);
  }

  useEffect(() => {
    if (rawError) {
      // 清除網址列上的 query 參數，維持乾淨 URL
      startTransition(() => {
        const url = new URL(window.location.href);
        url.searchParams.delete("authError");
        window.history.replaceState({}, "", url.pathname + (url.search || ""));
      });
    }
  }, [rawError]);

  const errorType = isDismissed ? null : prevError;

  if (!errorType) return null;

  const isQuotaFull = errorType === "QUOTA_FULL";

  function handleDismiss() {
    setIsDismissed(true);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={handleDismiss}
    >
      <div
        className="relative w-full max-w-sm bg-card text-card-foreground border border-border rounded-2xl shadow-2xl p-5 sm:p-6 flex flex-col gap-4 animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleDismiss}
          className="absolute right-4 top-4 text-muted-foreground hover:text-foreground transition rounded-full p-1 hover:bg-muted"
          aria-label="關閉"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isQuotaFull ? "bg-amber-500/10 text-amber-600" : "bg-red-500/10 text-red-600"
            }`}
          >
            <AlertCircle className="w-5 h-5 stroke-2" />
          </div>
          <div>
            <h3 className="text-base font-semibold tracking-tight text-foreground">
              {isQuotaFull ? "雲端同步名額已額滿" : "登入驗證暫時失敗"}
            </h3>
            <p className="text-xs text-muted-foreground">
              {isQuotaFull ? "目前僅供已登記之既有用戶登入" : "伺服器連線異常"}
            </p>
          </div>
        </div>

        <p className="text-xs text-foreground/80 leading-relaxed">
          {isQuotaFull
            ? "感謝您的熱情支持！目前首波雲端同步名額（50 位）已全數額滿，新用戶暫時無法啟用跨裝置同步。"
            : "雲端驗證伺服器暫時無法回應，請檢查網路連線或稍後再試。"}
        </p>

        {/* 本機資料安全保證卡片 */}
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 flex items-start gap-2.5 text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          <div>
            <p className="font-semibold">您的本機資料 100% 安全</p>
            <p className="text-[11px] opacity-90 mt-0.5">
              CaloLite 採用本機離線優先，即使未啟用雲端同步，您的所有飲食記錄與體重指標依然完整保存在本機瀏覽器中，功能毫無受限！
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          className="w-full h-10 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-medium text-xs sm:text-sm transition-all shadow-xs"
        >
          我知道了，繼續使用
        </button>
      </div>
    </div>
  );
}

export function AuthErrorToast() {
  return (
    <Suspense fallback={null}>
      <AuthErrorToastContent />
    </Suspense>
  );
}
