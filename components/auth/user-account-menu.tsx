"use client";

import { useState, useRef, useEffect } from "react";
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
} from "lucide-react";
import { useCrossDeviceSync } from "@/hooks/useCrossDeviceSync";
import { LoginDialog } from "@/components/auth/login-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export function UserAccountMenu() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLoginDialogOpen, setIsLoginDialogOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    variant: "success" | "danger";
  } | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);

  const {
    syncState,
    lastSyncedAt,
    errorMessage,
    syncNow,
    clearCloudBackup,
    isAuthLoading,
    isAuthenticated,
    user,
  } = useCrossDeviceSync();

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

  // 執行清空雲端快照
  async function handleConfirmDelete() {
    try {
      setIsDeleting(true);
      await clearCloudBackup();
      setIsConfirmOpen(false);
      setIsMenuOpen(false);
      setFeedback({
        isOpen: true,
        title: "雲端資料已清空",
        message: "雲端備份快照已徹底銷毀。您此台裝置上的飲食紀錄與身體指標依然完整保留。",
        variant: "success",
      });
    } catch {
      setIsConfirmOpen(false);
      setFeedback({
        isOpen: true,
        title: "清空失敗",
        message: "目前無法連線至雲端伺服器，請檢查網路連線或稍後再試。本機資料不受影響。",
        variant: "danger",
      });
    } finally {
      setIsDeleting(false);
    }
  }

  // 身分驗證載入中：共用完全相同的 36px 圓形按鈕外殼，邊框與位置 100% 穩固，僅內部圓心微呼吸
  if (isAuthLoading) {
    return (
      <div className="relative shrink-0" aria-label="身分載入中">
        <button
          type="button"
          disabled
          tabIndex={-1}
          className="relative h-9 w-9 rounded-full bg-card border border-border shadow-2xs flex items-center justify-center cursor-default"
        >
          <span className="w-3.5 h-3.5 rounded-full bg-muted animate-pulse" />
        </button>
      </div>
    );
  }

  // 未登入時：顯示輕巧的「雲端同步」按鈕
  if (!isAuthenticated) {
    return (
      <div className="shrink-0">
        <button
          type="button"
          onClick={() => setIsLoginDialogOpen(true)}
          title="開啟跨裝置雲端同步"
          className="h-9 px-3 flex items-center gap-1.5 rounded-full bg-card border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:border-foreground/40 hover:bg-muted transition-all active:scale-95 shadow-2xs shrink-0"
        >
          <Cloud className="w-3.5 h-3.5 stroke-[2] text-primary" />
          <span>登入同步</span>
        </button>

        <LoginDialog
          isOpen={isLoginDialogOpen}
          onClose={() => setIsLoginDialogOpen(false)}
        />
      </div>
    );
  }

  // 已登入：顯示頭像與狀態指示圓點（外框固定無任何位移）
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
          {syncState === "syncing" && (
            <span className="w-full h-full rounded-full bg-blue-500 animate-ping" />
          )}
          {syncState === "synced" && (
            <span className="w-full h-full rounded-full bg-emerald-500" />
          )}
          {syncState === "error" && (
            <span className="w-full h-full rounded-full bg-rose-500" />
          )}
          {syncState === "offline" && (
            <span className="w-full h-full rounded-full bg-neutral-400" />
          )}
          {syncState === "idle" && (
            <span className="w-full h-full rounded-full bg-neutral-300" />
          )}
        </span>
      </button>

      {/* 展開之浮動卡片選單 */}
      {isMenuOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-card text-card-foreground border border-border rounded-2xl shadow-xl p-3 z-50 flex flex-col gap-2.5 animate-in fade-in zoom-in-95 duration-150">
          {/* 使用者資訊摘要 */}
          <div className="flex items-center gap-2.5 px-2 py-1.5 border-b border-border/60">
            <div className="w-9 h-9 rounded-full bg-muted border border-border flex items-center justify-center shrink-0">
              {user?.name ? (
                <span className="text-sm font-semibold text-foreground select-none">
                  {user.name.trim().charAt(0).toUpperCase()}
                </span>
              ) : (
                <User className="w-4 h-4 text-muted-foreground" />
              )}
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-xs font-semibold truncate text-foreground">
                {user?.name || "已登入用戶"}
              </span>
              <span className="text-[11px] text-muted-foreground truncate">
                {user?.email || "跨裝置已連線"}
              </span>
            </div>
          </div>

          {/* 同步狀態資訊條 */}
          <div className="bg-muted/50 rounded-xl p-2.5 flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5">
              {syncState === "syncing" && (
                <>
                  <RefreshCw className="w-3.5 h-3.5 text-blue-500 animate-spin" />
                  <span className="text-blue-500 font-medium">雲端同步中...</span>
                </>
              )}
              {syncState === "synced" && (
                <>
                  <CloudCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-muted-foreground">
                    同步於 {formatSyncTime(lastSyncedAt)}
                  </span>
                </>
              )}
              {syncState === "error" && (
                <>
                  <CloudAlert className="w-3.5 h-3.5 text-rose-500" />
                  <span className="text-rose-500 truncate max-w-[120px]" title={errorMessage || "同步失敗"}>
                    {errorMessage || "同步異常"}
                  </span>
                </>
              )}
              {syncState === "offline" && (
                <>
                  <CloudOff className="w-3.5 h-3.5 text-neutral-400" />
                  <span className="text-neutral-400">目前離線</span>
                </>
              )}
              {syncState === "idle" && (
                <>
                  <Cloud className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-muted-foreground">已就緒</span>
                </>
              )}
            </div>

            {/* 手動觸發同步 */}
            <button
              type="button"
              disabled={syncState === "syncing"}
              onClick={() => syncNow()}
              className="p-1 rounded-md hover:bg-background text-muted-foreground hover:text-foreground transition disabled:opacity-40"
              title="立即與雲端同步"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${syncState === "syncing" ? "animate-spin" : ""}`}
              />
            </button>
          </div>

          {/* 同步異常時之安心提示（保證本地資料安全） */}
          {syncState === "error" && (
            <div className="bg-amber-500/10 border border-amber-500/20 text-amber-950 dark:text-amber-200 rounded-xl p-2 text-[11px] leading-relaxed flex flex-col gap-0.5">
              <div className="font-semibold flex items-center gap-1 text-amber-600 dark:text-amber-400">
                <CloudAlert className="w-3.5 h-3.5 shrink-0" />
                <span>雲端連線異常</span>
              </div>
              <p className="text-muted-foreground text-2xs">
                {errorMessage || "伺服器暫時無法回應"}。請放心，所有紀錄均完整安全地儲存在此裝置中，日常記錄完全不受影響。
              </p>
            </div>
          )}

          {/* 動作按鈕群組 */}
          <div className="flex flex-col gap-1 text-xs">
            {/* 清空雲端快照 */}
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => {
                setIsConfirmOpen(true);
                setIsMenuOpen(false);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-muted-foreground hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition text-left"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span>清空雲端備份（保留本機）</span>
            </button>

            {/* 登出 */}
            <button
              type="button"
              onClick={() => signOut()}
              className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition text-left"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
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
        title="確定清空雲端備份？"
        description="此操作將永久抹除存放在雲端伺服器上的備份快照。您這台裝置上的飲食紀錄與身體指標將完整保留，日常記帳不受任何影響。"
        confirmText="確定永久清空"
        cancelText="取消"
        variant="danger"
        isLoading={isDeleting}
      />

      {/* 結果反饋通知彈窗 */}
      {feedback && (
        <ConfirmDialog
          isOpen={feedback.isOpen}
          onClose={() => setFeedback(null)}
          onConfirm={() => setFeedback(null)}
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