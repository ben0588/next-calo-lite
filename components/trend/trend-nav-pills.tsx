"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { TimeframeMode } from "@/lib/trend-aggregator";

interface TrendNavPillsProps {
  mode: TimeframeMode;                            // 當前維度："week" | "month" | "year"
  onModeChange: (mode: TimeframeMode) => void;     // 切換維度模式
  backHref?: string;                               // 返回目標連結 (預設 "/")
  backLabel?: string;                              // 返回按鈕文字 (預設 "返回紀錄")
}

/**
 * 趨勢頂部導航列 (TrendNavPills)
 * 嚴格遵循 docs/DESIGN.md 與 .kiro/steering/ui-ux.md 規範：
 * 純粹單排極簡導覽列：左側返回按鈕 + 右側 Apple HIG 膠囊切換器 (週 / 月 / 年)
 */
export function TrendNavPills(props: TrendNavPillsProps) {
  const {
    mode,
    onModeChange,
    backHref = "/",
    backLabel = "返回紀錄",
  } = props;

  return (
    <div className="flex items-center justify-between gap-2 shrink-0 h-9">
      {/* 左側：返回按鈕 */}
      <Link
        href={backHref}
        transitionTypes={["nav-back"]}
        className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors py-1 px-1.5 -ml-1 rounded-lg hover:bg-muted active:scale-95 shrink-0"
      >
        <ArrowLeft className="w-3.5 h-3.5 stroke-2" />
        <span>{backLabel}</span>
      </Link>

      {/* 右側：緊湊型 nav-pill-group 膠囊切換器 (週 · 月 · 年 等寬對稱) */}
      <div className="inline-flex p-0.5 bg-muted/70 border border-border/80 rounded-full shadow-2xs shrink-0">
        <button
          type="button"
          onClick={() => onModeChange("week")}
          className={`py-1 px-3 min-w-9 rounded-full text-xs font-medium transition-[background-color,color,box-shadow] duration-150 text-center cursor-pointer ${
            mode === "week"
              ? "bg-surface text-foreground font-semibold shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          週
        </button>
        <button
          type="button"
          onClick={() => onModeChange("month")}
          className={`py-1 px-3 min-w-9 rounded-full text-xs font-medium transition-[background-color,color,box-shadow] duration-150 text-center cursor-pointer ${
            mode === "month"
              ? "bg-surface text-foreground font-semibold shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          月
        </button>
        <button
          type="button"
          onClick={() => onModeChange("year")}
          className={`py-1 px-3 min-w-9 rounded-full text-xs font-medium transition-[background-color,color,box-shadow] duration-150 text-center cursor-pointer ${
            mode === "year"
              ? "bg-surface text-foreground font-semibold shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          年
        </button>
      </div>
    </div>
  );
}
