"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Settings } from "lucide-react";
import { SettingsModal, SettingsSection } from "@/components/settings-modal";
import { UserAccountMenu } from "@/components/auth/user-account-menu";

export function Header() {
  const pathname = usePathname();
  const isHomePage = pathname === "/";
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [initialSection, setInitialSection] = useState<SettingsSection | null>(null);

  useEffect(() => {
    function handleOpenSettingsEvent(e: Event) {
      const detail = (e as CustomEvent<{ section?: SettingsSection }>).detail;
      setInitialSection(detail?.section ?? null);
      setIsSettingsOpen(true);
    }
    window.addEventListener("calo_open_settings", handleOpenSettingsEvent);
    return () => window.removeEventListener("calo_open_settings", handleOpenSettingsEvent);
  }, []);

  function handleOpenSettings() {
    setInitialSection(null);
    setIsSettingsOpen(true);
  }

  function handleCloseSettings() {
    setIsSettingsOpen(false);
    setInitialSection(null);
  }

  return (
    <>
      <header className="w-full flex items-center justify-between pb-1">
        {/* 品牌標題與向量 Logo */}
        <Link
          href="/"
          transitionTypes={isHomePage ? undefined : ["nav-back"]}
          className="flex items-center gap-2.5 hover:opacity-90 transition group"
        >
          <Image
            src="/logo.svg"
            alt="CaloLite Logo"
            width={32}
            height={32}
            className="w-8 h-8 rounded-lg shadow-2xs group-hover:scale-105 transition-transform shrink-0"
            priority
          />
          <div className="flex flex-col gap-0.5">
            {isHomePage ? (
              <h1 className="text-xl font-semibold tracking-tight text-foreground leading-tight">
                CaloLite 輕卡日記
              </h1>
            ) : (
              <span className="text-xl font-semibold tracking-tight text-foreground leading-tight">
                CaloLite 輕卡日記
              </span>
            )}
            <p className="text-xs text-muted-foreground">
              極簡每日熱量速記，無負擔管理飲食
            </p>
          </div>
        </Link>

        {/* 右上角操作按鈕群組：跨裝置同步與系統設定 */}
        <div className="flex items-center gap-2 shrink-0">
          <UserAccountMenu />

          {/* 右上角齒輪：36x36px 正圓按鈕 */}
          <button
            type="button"
            onClick={handleOpenSettings}
            title="系統設定與資料備份"
            aria-label="系統設定與資料備份"
            className="h-9 w-9 flex items-center justify-center rounded-full bg-card border border-border text-muted-foreground hover:text-foreground hover:border-foreground/40 hover:bg-muted transition-[transform,color,background-color,border-color] duration-150 active:scale-95 shadow-2xs shrink-0"
          >
            <Settings className="w-4.5 h-4.5 stroke-[1.8]" aria-hidden="true" />
          </button>
        </div>
      </header>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={handleCloseSettings}
        initialSection={initialSection}
      />
    </>
  );
}
