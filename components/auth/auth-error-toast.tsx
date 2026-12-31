"use client";

import { useEffect, useState, useTransition, Suspense, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "next/navigation";
import { AlertCircle, X, ShieldCheck } from "lucide-react";

const emptySubscribe = () => () => {};

function AuthErrorToastContent() {
  const isMounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const searchParams = useSearchParams();
  const rawError = searchParams.get("authError");
  const [isDismissed, setIsDismissed] = useState(false);
  const [prevError, setPrevError] = useState(rawError);
  const [, startTransition] = useTransition();

  // 當 URL 出現新的非空錯誤參數時，鎖定至 prevError 並重設關閉狀態（避免 replaceState 清網址後瞬間自毀）
  if (rawError && rawError !== prevError) {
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

  useEffect(() => {
    if (!errorType) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setIsDismissed(true);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [errorType]);

  if (!errorType || !isMounted) return null;

  const isQuotaFull = errorType === "QUOTA_FULL";

  function handleDismiss() {
    setIsDismissed(true);
  }

  const dialogContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-overlay-enter"
      onClick={handleDismiss}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        className="relative w-full max-w-sm bg-card-solid text-card-foreground border border-border rounded-2xl shadow-2xl p-5 sm:p-6 flex flex-col gap-4 animate-dialog-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleDismiss}
          className="absolute right-4 top-4 text-muted-foreground hover:text-foreground transition-colors rounded-full p-1 hover:bg-muted"
          aria-label="關閉"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isQuotaFull ? "bg-warning-fill/12 text-warning" : "bg-danger/12 text-danger"
            }`}
          >
            <AlertCircle className="w-5 h-5 stroke-2" aria-hidden="true" />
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

        <p className="text-xs text-foreground/85 leading-relaxed">
          {isQuotaFull
            ? "感謝您的熱情支持！目前首波雲端同步名額（50 位）已全數額滿，新用戶暫時無法啟用跨裝置同步。"
            : "雲端驗證伺服器暫時無法回應，請檢查網路連線或稍後再試。"}
        </p>

        {/* 本機資料安全保證卡片 */}
        <div className="bg-success/10 border border-success/25 rounded-xl p-3 flex items-start gap-2.5 text-xs text-success leading-relaxed">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-success" aria-hidden="true" />
          <div>
            <p className="font-semibold">您的本機資料 100% 安全</p>
            <p className="text-[11px] text-foreground/85 mt-0.5">
              CaloLite 採用本機離線優先，即使未啟用雲端同步，您的所有飲食記錄與體重指標依然完整保存在本機瀏覽器中，功能毫無受限！
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          className="w-full h-10 rounded-full bg-primary text-primary-foreground hover:opacity-90 font-medium text-xs sm:text-sm transition-[transform,opacity] duration-150 active:scale-[0.98] shadow-xs"
        >
          我知道了，繼續使用
        </button>
      </div>
    </div>
  );

  return createPortal(dialogContent, document.body);
}

export function AuthErrorToast() {
  return (
    <Suspense fallback={null}>
      <AuthErrorToastContent />
    </Suspense>
  );
}
