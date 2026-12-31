"use client";

import { useState, useRef, useEffect, useSyncExternalStore } from "react";
import { signOut } from "next-auth/react";
import {
  Cloud,
  CloudCheck,
  CloudAlert,
  CloudOff,
  RefreshCw,
  LogOut,
  Trash2,
  User,
  Pause,
  Play,
} from "lucide-react";
import { useCrossDeviceSync } from "@/hooks/useCrossDeviceSync";
import { LoginDialog } from "@/components/auth/login-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

function subscribeAuthHint(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener("calo_auth_hint_changed", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("calo_auth_hint_changed", callback);
  };
}

function getAuthHintSnapshot(): "authed" | "guest" {
  if (typeof window === "undefined") return "guest";
  return (localStorage.getItem("calo_auth_hint") as "authed" | "guest") || "guest";
}

function getServerAuthHintSnapshot(): "authed" | "guest" {
  return "guest";
}

const emptySubscribe = () => () => {};
function useIsMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function UserAccountMenu() {
  const isMounted = useIsMounted();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLoginDialogOpen, setIsLoginDialogOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    variant: "success" | "danger";
    shouldSignOut?: boolean;
  } | null>(null);

  // 透過 useSyncExternalStore 安全讀取歷史登入標記，杜絕 Hydration Mismatch 與 Cascading Render
  const authHint = useSyncExternalStore(
    subscribeAuthHint,
    getAuthHintSnapshot,
    getServerAuthHintSnapshot
  );

  const menuRef = useRef<HTMLDivElement>(null);

  const {
    syncState,
    lastSyncedAt,
    errorMessage,
    isSyncPaused,
    pauseSync,
    resumeSync,
    clearCloudBackup,
    isAuthLoading,
    isAuthenticated,
    user,
  } = useCrossDeviceSync();

  // 狀態穩定後非同步回寫最新標記至本機
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isAuthenticated) {
      localStorage.setItem("calo_auth_hint", "authed");
      window.dispatchEvent(new Event("calo_auth_hint_changed"));
    } else if (!isAuthLoading) {
      localStorage.setItem("calo_auth_hint", "guest");
      window.dispatchEvent(new Event("calo_auth_hint_changed"));
    }
  }, [isAuthenticated, isAuthLoading]);

  // 點擊外部自動關閉選單
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    }
    if (isMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isMenuOpen]);

  // 格式化最後同步時間（純函式，避免在渲染時呼叫 Date.now）
  function formatSyncTime(timestamp: number | null): string {
    if (!timestamp) return "尚未同步";
    const d = new Date(timestamp);
    const month = d.getMonth() + 1;
    const date = d.getDate();
    const hours = d.getHours().toString().padStart(2, "0");
    const minutes = d.getMinutes().toString().padStart(2, "0");
    return `${month}/${date} ${hours}:${minutes}`;
  }

  // 執行註銷並刪除雲端帳號
  async function handleConfirmDelete() {
    try {
      setIsDeleting(true);
      await clearCloudBackup();
      setIsConfirmOpen(false);
      setIsMenuOpen(false);
      setFeedback({
        isOpen: true,
        title: "雲端帳號已註銷",
        message:
          "雲端所有快照備份已徹底銷毀、同步配額名額已釋放。您這台裝置上的飲食紀錄與身體指標已 100% 完整保留，點擊確認後將為您安全登出並切換回純本機模式。",
        variant: "success",
        shouldSignOut: true,
      });
    } catch {
      setIsConfirmOpen(false);
      setFeedback({
        isOpen: true,
        title: "註銷失敗",
        message:
          "目前無法連線至雲端伺服器，請檢查網路連線或稍後再試。本機資料不受影響。",
        variant: "danger",
        shouldSignOut: false,
      });
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleFeedbackClose() {
    const shouldSignOut = feedback?.shouldSignOut;
    setFeedback(null);
    if (shouldSignOut) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("calo_auth_hint");
      }
      await signOut();
    }
  }

  // 判定是否屬於登入者狀態（含身分載入中預判）
  const isAuthed = isAuthenticated || (isAuthLoading && authHint === "authed");

  // 水合掛載或驗證載入中（方案 1：與首頁刷新水合生命週期聯動，確保呈現明確的 animate-pulse 閃動體驗）
  const isLoading = !isMounted || isAuthLoading;

  if (isLoading) {
    if (isAuthed) {
      return (
        <div className="relative shrink-0" aria-label="身分載入中">
          <button
            type="button"
            disabled
            tabIndex={-1}
            className="h-9 w-9 rounded-full bg-card border border-border shadow-2xs flex items-center justify-center cursor-default select-none animate-pulse"
          >
            <span className="w-4 h-4 rounded-full bg-muted-foreground/30" />
          </button>
        </div>
      );
    }

    return (
      <div className="shrink-0" aria-label="身分載入中">
        <button
          type="button"
          disabled
          tabIndex={-1}
          className="h-9 px-3.5 flex items-center justify-center gap-1.5 rounded-full bg-card border border-border shadow-2xs cursor-default select-none animate-pulse"
        >
          <Cloud className="w-3.5 h-3.5 stroke-2 text-primary/40 shrink-0" />
          <span className="text-xs font-medium text-muted-foreground/40 tracking-tight leading-none select-none">
            登入同步
          </span>
        </button>
      </div>
    );
  }

  // 未登入時：長橢圓按鈕 + 雲 icon + 登入同步，水平垂直完美居中，與加載態 1:1 對齊零抖動
  if (!isAuthenticated) {
    return (
      <div className="shrink-0">
        <button
          type="button"
          onClick={() => setIsLoginDialogOpen(true)}
          title="開啟跨裝置雲端同步"
          className="h-9 px-3.5 flex items-center justify-center gap-1.5 rounded-full bg-card border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:border-foreground/40 hover:bg-muted transition-colors active:scale-95 shadow-2xs shrink-0 select-none tracking-tight leading-none"
        >
          <Cloud className="w-3.5 h-3.5 stroke-2 text-primary shrink-0" />
          <span className="leading-none">登入同步</span>
        </button>

        <LoginDialog
          isOpen={isLoginDialogOpen}
          onClose={() => setIsLoginDialogOpen(false)}
        />
      </div>
    );
  }

  // 已登入：顯示 36px 圓形頭像與狀態指示圓點（外框固定無任何位移）
  return (
    <div className="relative shrink-0" ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsMenuOpen((prev) => !prev)}
        title="跨裝置同步與帳號管理"
        className="relative h-9 w-9 rounded-full bg-card border border-border hover:border-foreground/40 hover:bg-muted transition-colors active:scale-95 shadow-2xs flex items-center justify-center overflow-visible"
      >
        {user?.name ? (
          <span className="text-xs font-semibold text-foreground tracking-tight select-none leading-none">
            {user.name.trim().charAt(0).toUpperCase()}
          </span>
        ) : (
          <User className="w-4.5 h-4.5 text-muted-foreground stroke-[1.8]" />
        )}

        {/* 狀態燈號小圓點 (定位於右下角) */}
        <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-background flex items-center justify-center">
          {isSyncPaused && (
            <span className="w-full h-full rounded-full bg-amber-500" />
          )}
          {!isSyncPaused && syncState === "syncing" && (
            <span className="w-full h-full rounded-full bg-accent animate-ping motion-reduce:animate-none" />
          )}
          {!isSyncPaused && syncState === "synced" && (
            <span className="w-full h-full rounded-full bg-success-fill" />
          )}
          {!isSyncPaused && syncState === "error" && (
            <span className="w-full h-full rounded-full bg-danger-fill" />
          )}
          {!isSyncPaused && syncState === "offline" && (
            <span className="w-full h-full rounded-full bg-muted-foreground/60" />
          )}
          {!isSyncPaused && syncState === "idle" && (
            <span className="w-full h-full rounded-full bg-muted-foreground/40" />
          )}
        </span>
      </button>

      {/* 展開之浮動卡片選單 (實體底色防透字，從右上角原點展開) */}
      {isMenuOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-card-solid text-foreground border border-border rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.16)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.55)] p-3 z-50 flex flex-col gap-2.5 origin-top-right animate-popover-enter">
          {/* 使用者資訊摘要：左側官方品牌圓章，右側純淨姓名與信箱 */}
          <div className="flex items-center gap-2.5 px-2 py-1.5 border-b border-border/60">
            {/* 左側：官方品牌圓徽章 (Google 白底四色 / LINE 綠底泡泡，消除與頂部按鈕重複之首字) */}
            {(() => {
              const provider =
                user?.provider ||
                (user?.id?.startsWith("line_") ? "line" : user?.id?.startsWith("google_") ? "google" : null);
              const isLine = provider?.toLowerCase() === "line";
              const isGoogle = provider?.toLowerCase() === "google";

              if (isLine) {
                return (
                  <div
                    title="已連結 LINE 帳號"
                    className="w-9 h-9 rounded-full bg-[#06C755] shadow-2xs flex items-center justify-center shrink-0 select-none overflow-hidden"
                  >
                    <svg className="w-5 h-5 fill-white" viewBox="0 0 24 24">
                      <path d="M24 10.304c0-5.369-5.383-9.738-12-9.738-6.616 0-12 4.369-12 9.738 0 4.814 4.269 8.846 10.019 9.587.39.085.922.26 1.057.595.122.302.08.775.039 1.081l-.167 1.006c-.051.306-.245 1.197 1.05 1.05 1.294-.147 6.985-4.114 9.53-7.042C23.048 14.856 24 12.695 24 10.304z" />
                    </svg>
                  </div>
                );
              }

              if (isGoogle) {
                return (
                  <div
                    title="已連結 Google 帳號"
                    className="w-9 h-9 rounded-full bg-surface border border-border shadow-2xs flex items-center justify-center shrink-0 select-none overflow-hidden"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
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
                  </div>
                );
              }

              // 無特定 Provider 時之安全保底呈現
              return (
                <div className="w-9 h-9 rounded-full bg-muted border border-border flex items-center justify-center shrink-0">
                  {user?.name ? (
                    <span className="text-sm font-semibold text-foreground select-none">
                      {user.name.trim().charAt(0).toUpperCase()}
                    </span>
                  ) : (
                    <User className="w-4 h-4 text-muted-foreground" />
                  )}
                </div>
              );
            })()}

            {/* 右側：純淨姓名與信箱/狀態 (100% 乾淨文字階層，零漂浮雜訊) */}
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-xs font-semibold truncate text-foreground leading-snug">
                {user?.name || "已登入用戶"}
              </span>
              <span className="text-[11px] text-muted-foreground truncate leading-snug">
                {user?.email || "跨裝置已連線"}
              </span>
            </div>
          </div>

          {/* 同步狀態資訊條 */}
          <div className="bg-muted/70 rounded-xl p-2.5 flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 min-w-0 flex-1 mr-2">
              {isSyncPaused ? (
                <>
                  <Pause className="w-3.5 h-3.5 text-warning shrink-0" aria-hidden="true" />
                  <span className="text-warning font-medium truncate">
                    已暫停同步（本機模式）
                  </span>
                </>
              ) : (
                <>
                  {syncState === "syncing" && (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 text-accent animate-spin shrink-0" aria-hidden="true" />
                      <span className="text-accent font-medium">雲端同步中…</span>
                    </>
                  )}
                  {syncState === "synced" && (
                    <>
                      <CloudCheck className="w-3.5 h-3.5 text-success shrink-0" aria-hidden="true" />
                      <span className="text-muted-foreground truncate">
                        同步於 {formatSyncTime(lastSyncedAt)}
                      </span>
                    </>
                  )}
                  {syncState === "error" && (
                    <>
                      <CloudAlert className="w-3.5 h-3.5 text-danger shrink-0" aria-hidden="true" />
                      <span className="text-danger truncate" title={errorMessage || "同步失敗"}>
                        {errorMessage || "同步異常"}
                      </span>
                    </>
                  )}
                  {syncState === "offline" && (
                    <>
                      <CloudOff className="w-3.5 h-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
                      <span className="text-muted-foreground">目前離線</span>
                    </>
                  )}
                  {syncState === "idle" && (
                    <>
                      <Cloud className="w-3.5 h-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
                      <span className="text-muted-foreground">已就緒</span>
                    </>
                  )}
                </>
              )}
            </div>

            {/* 操作按鈕群組：暫停/恢復 */}
            <div className="flex items-center gap-1 shrink-0">
              {isSyncPaused ? (
                <button
                  type="button"
                  onClick={() => resumeSync()}
                  className="px-2 py-1 rounded-lg bg-accent/12 hover:bg-accent/20 text-accent text-[11px] font-medium transition-colors flex items-center gap-1 active:scale-95"
                  title="恢復雲端同步"
                >
                  <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                  <span>恢復</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => pauseSync()}
                  className="p-1 rounded-md hover:bg-surface text-muted-foreground hover:text-foreground transition-colors active:scale-95"
                  title="暫停雲端同步（維持登入）"
                  aria-label="暫停雲端同步"
                >
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* 同步異常時之安心提示（保證本地資料安全） */}
          {syncState === "error" && (
            <div className="bg-warning-fill/12 border border-warning-fill/25 text-foreground rounded-xl p-2 text-[11px] leading-relaxed flex flex-col gap-0.5">
              <div className="font-semibold flex items-center gap-1 text-warning">
                <CloudAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>雲端連線異常</span>
              </div>
              <p className="text-muted-foreground text-[11px]">
                {errorMessage || "伺服器暫時無法回應"}。請放心，所有紀錄均完整安全地儲存在此裝置中，日常記錄完全不受影響。
              </p>
            </div>
          )}

          {/* 動作按鈕群組 */}
          <div className="flex flex-col gap-1 text-xs">
            {/* 註銷並刪除雲端帳號 */}
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => {
                setIsConfirmOpen(true);
                setIsMenuOpen(false);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-muted-foreground hover:text-danger hover:bg-danger/10 transition-colors text-left"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>註銷並刪除雲端帳號</span>
            </button>

            {/* 登出 */}
            <button
              type="button"
              onClick={() => signOut()}
              className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors text-left"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>登出帳號</span>
            </button>
          </div>
        </div>
      )}

      {/* 二次防呆確認彈窗 */}
      <ConfirmDialog
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleConfirmDelete}
        title="確定註銷並刪除雲端帳號？"
        description="此操作將永久銷毀存放在伺服器上的所有備份快照、釋放您的連線配額名額，並為您登出帳號。您這台裝置上的飲食紀錄與身體指標將 100% 完整保留，轉換為純本機單機模式。"
        confirmText={isDeleting ? "正在註銷抹除…" : "確定註銷刪除"}
        cancelText="取消"
        variant="danger"
        isLoading={isDeleting}
      />

      {/* 結果反饋通知彈窗 */}
      {feedback && (
        <ConfirmDialog
          isOpen={feedback.isOpen}
          onClose={handleFeedbackClose}
          onConfirm={handleFeedbackClose}
          title={feedback.title}
          description={feedback.message}
          confirmText="我知道了"
          cancelText={null}
          variant={feedback.variant}
        />
      )}
    </div>
  );
}