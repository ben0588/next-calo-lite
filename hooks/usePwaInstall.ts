"use client";

import { useEffect, useState, useCallback, useSyncExternalStore } from "react";

/**
 * PWA 安裝狀態 Hook
 *
 * 遵循 React 19 規範，以 useSyncExternalStore 訂閱外部環境狀態，
 * 杜絕 effect 內部的同步 setState 與 cascading renders。
 */

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
  prompt(): Promise<void>;
}

export type PwaInstallStatus =
  | "standalone"      // 已經以 App 模式運行
  | "installable"     // Chromium beforeinstallprompt 可用，支援一鍵安裝
  | "ios"             // iOS 裝置 (Safari / Chrome 等)，Apple 系統限制無一鍵按鈕，需條列手動步驟
  | "manual";         // 其他環境，提供選單安裝引導

interface UsePwaInstallReturn {
  /** 當前 PWA 安裝狀態 */
  status: PwaInstallStatus;
  /** 觸發原生安裝提示（僅 installable 狀態可用） */
  promptInstall: () => Promise<void>;
  /** 使用者是否已透過提示完成安裝 */
  justInstalled: boolean;
}

// 訂閱 standalone mediaQuery 變更
function subscribeStandalone(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mediaQuery = window.matchMedia("(display-mode: standalone)");
  mediaQuery.addEventListener("change", callback);
  return function cleanup() {
    mediaQuery.removeEventListener("change", callback);
  };
}

// 用戶端快照：安全判定目前環境
function getClientSnapshot(): "standalone" | "ios" | "manual" {
  if (typeof window === "undefined") return "manual";

  // 1. standalone 檢測（已安裝）
  if (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  ) {
    return "standalone";
  }

  // 2. iOS 裝置檢測（iPhone / iPad / iPod，不論 Safari、Chrome、Edge、Line 內開）
  const ua = window.navigator.userAgent;
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  if (isIos) {
    return "ios";
  }

  return "manual";
}

// 伺服器端快照：預設為 manual 確保水合一致
function getServerSnapshot(): "standalone" | "ios" | "manual" {
  return "manual";
}

export function usePwaInstall(): UsePwaInstallReturn {
  const baseStatus = useSyncExternalStore(
    subscribeStandalone,
    getClientSnapshot,
    getServerSnapshot
  );
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [justInstalled, setJustInstalled] = useState(false);

  useEffect(function subscribeInstallEvents() {
    function handleBeforeInstallPrompt(e: Event) {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    }

    function handleAppInstalled() {
      setJustInstalled(true);
      setDeferredPrompt(null);
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return function cleanup() {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const promptInstall = useCallback(async function triggerInstall() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setJustInstalled(true);
    }
    setDeferredPrompt(null);
  }, [deferredPrompt]);

  // 純衍生狀態 (Derived state)，無 cascading renders
  let status: PwaInstallStatus = baseStatus;
  if (justInstalled || baseStatus === "standalone") {
    status = "standalone";
  } else if (deferredPrompt) {
    status = "installable";
  }

  return { status, promptInstall, justInstalled };
}

