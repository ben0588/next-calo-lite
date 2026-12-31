"use client";

import React, { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { X, AlertTriangle, AlertCircle, Info, Loader2 } from "lucide-react";

const emptySubscribe = () => () => {};

export interface ConfirmDialogProps {
  /** 控制彈窗顯示與否 */
  isOpen: boolean;
  /** 點擊關閉或取消的回調 */
  onClose: () => void;
  /** 點擊確認按鈕的回調（支援 async 非同步操作） */
  onConfirm: () => void | Promise<void>;
  /** 彈窗標題 */
  title: string;
  /** 詳細說明文字或自訂 React 節點 */
  description: React.ReactNode;
  /** 確認按鈕文字，預設「確認」 */
  confirmText?: string;
  /** 取消按鈕文字，若為 null 或空字串則不顯示取消按鈕（作為 Alert 模式） */
  cancelText?: string | null;
  /** 操作危險等級，影響色彩風格：danger (紅色), warning (琥珀色), default (主色) */
  variant?: "danger" | "warning" | "default" | "success";
  /** 是否正在執行操作中（禁用按鈕並顯示旋轉中指示器） */
  isLoading?: boolean;
}

/**
 * 現代極簡風格確認對話框 (Confirm / Alert Dialog)
 *
 * @remarks
 * 取代傳統瀏覽器原生 window.confirm 與 window.alert。
 * 採用 Tailwind 4 與 Lucide-react 打造，支援深淺色主題自適應、毛玻璃遮罩、ESC 鍵退出。
 */
export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = "確認",
  cancelText = "取消",
  variant = "default",
  isLoading = false,
}: ConfirmDialogProps) {
  const isMounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  // 監聽鍵盤 ESC 鍵自動關閉並鎖定背景捲動
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isLoading) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isLoading, onClose]);

  if (!isOpen || !isMounted) return null;

  // 根據 variant 決定圖示與色彩 (全面通過 WCAG 2.2 AA 對比度)
  const getVariantStyles = () => {
    switch (variant) {
      case "danger":
        return {
          iconBg: "bg-danger/12 text-danger",
          icon: <AlertCircle className="w-5 h-5 stroke-2" aria-hidden="true" />,
          confirmBtn:
            "bg-danger-solid hover:opacity-90 text-danger-foreground shadow-xs active:scale-[0.98]",
        };
      case "warning":
        return {
          iconBg: "bg-warning-fill/12 text-warning",
          icon: <AlertTriangle className="w-5 h-5 stroke-2" aria-hidden="true" />,
          confirmBtn:
            "bg-warning-solid hover:opacity-90 text-warning-foreground shadow-xs active:scale-[0.98]",
        };
      case "success":
        return {
          iconBg: "bg-success/12 text-success",
          icon: <Info className="w-5 h-5 stroke-2" aria-hidden="true" />,
          confirmBtn:
            "bg-primary hover:opacity-90 text-primary-foreground shadow-xs active:scale-[0.98]",
        };
      case "default":
      default:
        return {
          iconBg: "bg-primary/10 text-primary",
          icon: <Info className="w-5 h-5 stroke-2" aria-hidden="true" />,
          confirmBtn:
            "bg-primary text-primary-foreground hover:opacity-90 shadow-xs active:scale-[0.98]",
        };
    }
  };

  const currentVariant = getVariantStyles();

  const dialogContent = (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-overlay-enter"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isLoading) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="relative w-full max-w-sm bg-card-solid text-card-foreground border border-border rounded-2xl shadow-xl p-5 sm:p-6 flex flex-col gap-4 animate-dialog-enter">
        {/* 右上角關閉 X 按鈕 */}
        {!isLoading && (
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 text-muted-foreground hover:text-foreground transition rounded-full p-1 hover:bg-muted"
            aria-label="關閉"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {/* 標題與圖示 */}
        <div className="flex items-start gap-3 pr-6">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${currentVariant.iconBg}`}
          >
            {currentVariant.icon}
          </div>
          <div className="flex flex-col gap-1">
            <h3
              id="confirm-dialog-title"
              className="text-base font-semibold tracking-tight leading-snug text-foreground"
            >
              {title}
            </h3>
            <div className="text-xs text-muted-foreground leading-relaxed">
              {description}
            </div>
          </div>
        </div>

        {/* 操作按鈕群組 */}
        <div className="flex items-center justify-end gap-2 pt-2">
          {cancelText && (
            <button
              type="button"
              disabled={isLoading}
              onClick={onClose}
              className="h-9 px-4 rounded-xl border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition disabled:opacity-50 active:scale-[0.98]"
            >
              {cancelText}
            </button>
          )}

          <button
            type="button"
            disabled={isLoading}
            onClick={() => onConfirm()}
            className={`h-9 px-4 rounded-xl text-xs font-medium transition flex items-center justify-center gap-1.5 disabled:opacity-50 ${currentVariant.confirmBtn}`}
          >
            {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{confirmText}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(dialogContent, document.body);
}
