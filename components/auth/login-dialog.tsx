"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { X, Smartphone, Lock, AlertCircle, Sparkles } from "lucide-react";

interface LoginDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

interface CapacityState {
  isFull: boolean;
  currentCount: number;
  maxUsers: number;
  remainingSlots: number;
}

export function LoginDialog({ isOpen, onClose }: LoginDialogProps) {
  const [agreed, setAgreed] = useState(false);
  const [isLoading, setIsLoading] = useState<"google" | "line" | null>(null);
  const [capacity, setCapacity] = useState<CapacityState | null>(null);

  // 當彈窗開啟時預先探測容量狀態
  useEffect(() => {
    if (!isOpen) return;
    let isCancelled = false;

    fetch("/api/auth/capacity")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: CapacityState | null) => {
        if (!isCancelled && data) {
          setCapacity(data);
        }
      })
      .catch(() => {});

    return () => {
      isCancelled = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  async function handleSignIn(provider: "google" | "line") {
    if (!agreed) return;
    try {
      setIsLoading(provider);
      await signIn(provider, { redirectTo: "/" });
    } catch (error) {
      console.error("Sign in failed:", error);
      setIsLoading(null);
    }
  }

  const isFull = capacity?.isFull ?? false;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-sm bg-card text-card-foreground border border-border rounded-2xl shadow-xl p-5 sm:p-6 flex flex-col gap-4 animate-in zoom-in-95 duration-150">
        {/* 頂部關閉按鈕 */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 text-muted-foreground hover:text-foreground transition rounded-full p-1 hover:bg-muted"
          aria-label="關閉"
        >
          <X className="w-4 h-4" />
        </button>

        {/* 標題與圖示 */}
        <div className="flex flex-col gap-1.5 pr-6">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Smartphone className="w-5 h-5 stroke-2" />
            </div>
            {capacity && (
              <span
                className={`text-[11px] font-medium px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                  isFull
                    ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20"
                    : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                }`}
              >
                {isFull ? (
                  <>
                    <AlertCircle className="w-3 h-3" />
                    名額已滿 ({capacity.maxUsers}/{capacity.maxUsers})
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3 h-3" />
                    限量封測中 (剩餘 {capacity.remainingSlots} 名)
                  </>
                )}
              </span>
            )}
          </div>
          <h2 className="text-lg font-semibold tracking-tight leading-snug">
            啟用跨裝置同步
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            CaloLite 預設採用本機離線優先。若無多裝置同步需求，您無需登入即可無限制自由使用。
          </p>
        </div>

        {/* 滿額預警橫幅 */}
        {isFull && (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <div className="flex flex-col gap-0.5">
              <p className="font-semibold">目前首波名額已額滿</p>
              <p className="text-[11px] opacity-90">
                僅開放**已取得名額之既有用戶**登入；新用戶暫時無法建立雲端同步，但本機所有功能依然 100% 正常使用！
              </p>
            </div>
          </div>
        )}

        {/* 安全與隱私保護提示 */}
        <div className="bg-muted/40 border border-border/70 rounded-xl p-3 flex items-start gap-2.5 text-xs text-muted-foreground leading-relaxed">
          <Lock className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>
            雲端備份採用 LZ-String 傳輸壓縮與隔離存放，僅供您在不同手機或電腦間恢復資料。
          </span>
        </div>

        {/* 強制同意法規 Checkbox */}
        <label className="flex items-start gap-2.5 p-3 rounded-xl bg-muted/60 border border-border cursor-pointer select-none transition hover:bg-muted/80">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 w-4 h-4 rounded border-border text-primary focus:ring-primary/20 accent-primary cursor-pointer"
          />
          <span className="text-xs text-foreground/80 leading-relaxed">
            我已閱讀並同意{" "}
            <Link
              href="/terms"
              target="_blank"
              className="text-foreground font-semibold underline underline-offset-2 hover:text-primary"
              onClick={(e) => e.stopPropagation()}
            >
              服務條款
            </Link>{" "}
            與{" "}
            <Link
              href="/privacy"
              target="_blank"
              className="text-foreground font-semibold underline underline-offset-2 hover:text-primary"
              onClick={(e) => e.stopPropagation()}
            >
              隱私權政策
            </Link>
            ，知悉同步功能將儲存加密快照至雲端伺服器。
          </span>
        </label>

        {/* 登入按鈕群組 */}
        <div className="flex flex-col gap-2.5 pt-1">
          {/* Google 登入 */}
          <button
            type="button"
            disabled={!agreed || isLoading !== null}
            onClick={() => handleSignIn("google")}
            className="w-full h-10.5 rounded-xl border border-border bg-card hover:bg-muted active:scale-[0.99] font-medium text-xs sm:text-sm text-foreground flex items-center justify-center gap-2.5 transition-all shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-card"
          >
            {/* Google 彩色 SVG */}
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.27A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.57.38-2.27V6.58H1.25A11.96 11.96 0 0 0 0 12c0 1.92.45 3.74 1.25 5.42l4.03-3.15z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
              />
            </svg>
            <span>
              {isLoading === "google"
                ? "連線驗證中..."
                : isFull
                  ? "以 Google 帳號登入 (既有用戶)"
                  : "使用 Google 帳號繼續"}
            </span>
          </button>

          {/* LINE 登入 */}
          <button
            type="button"
            disabled={!agreed || isLoading !== null}
            onClick={() => handleSignIn("line")}
            className="w-full h-10.5 rounded-xl border border-[#06C755] bg-[#06C755] hover:bg-[#05b34c] text-white active:scale-[0.99] font-medium text-xs sm:text-sm flex items-center justify-center gap-2.5 transition-all shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-[#06C755]"
          >
            {/* LINE SVG */}
            <svg className="w-4.5 h-4.5 fill-current shrink-0" viewBox="0 0 24 24">
              <path d="M24 10.304c0-5.369-5.383-9.738-12-9.738-6.616 0-12 4.369-12 9.738 0 4.814 4.269 8.846 10.019 9.587.39.085.922.26 1.057.595.122.302.08.775.039 1.081l-.167 1.006c-.051.306-.245 1.197 1.05 1.05 1.294-.147 6.985-4.114 9.53-7.042C23.048 14.856 24 12.695 24 10.304z" />
            </svg>
            <span>
              {isLoading === "line"
                ? "連線驗證中..."
                : isFull
                  ? "以 LINE 帳號登入 (既有用戶)"
                  : "使用 LINE 帳號繼續"}
            </span>
          </button>
        </div>

        {!agreed && (
          <p className="text-[11px] text-center text-muted-foreground/80">
            請先勾選同意條款以啟用第三方登入按鈕
          </p>
        )}
      </div>
    </div>
  );
}