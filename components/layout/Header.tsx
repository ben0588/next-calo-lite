"use client";

import { useState } from "react";
import Link from "next/link";
import { Settings } from "lucide-react";
import { SettingsModal } from "@/components/settings-modal";

export function Header() {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  function handleOpenSettings() {
    setIsSettingsOpen(true);
  }

  function handleCloseSettings() {
    setIsSettingsOpen(false);
  }

  return (
    <>
      <header className="w-full flex items-center justify-between pb-1">
        <div className="flex flex-col gap-0.5">
          <Link href="/" className="hover:opacity-85 transition">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              CaloLite 輕卡日記
            </h1>
          </Link>
          <p className="text-xs text-muted-foreground">
            極簡每日熱量速記，無負擔管理飲食
          </p>
        </div>

        {/* 右上角齒輪：Cal.com button-icon-circular 規範 (36x36px 正圓 + 1px 細線框 + 輕柔懸停) */}
        <button
          type="button"
          onClick={handleOpenSettings}
          title="系統設定與資料備份"
          className="h-9 w-9 flex items-center justify-center rounded-full bg-card border border-border text-muted-foreground hover:text-foreground hover:border-foreground/40 hover:bg-muted transition-all active:scale-95 shadow-2xs"
        >
          <Settings className="w-4.5 h-4.5 stroke-[1.8]" />
        </button>
      </header>

      <SettingsModal isOpen={isSettingsOpen} onClose={handleCloseSettings} />
    </>
  );
}
