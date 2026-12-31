import Link from "next/link";
import { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";

interface PageHeaderProps {
  title?: string;
  backHref?: string;
  backLabel?: string;
  rightElement?: ReactNode;
}

export function PageHeader(props: PageHeaderProps) {
  const {
    title,
    backHref = "/",
    backLabel = "返回紀錄",
    rightElement,
  } = props;

  return (
    <header className="shrink-0 flex items-center justify-between py-1 mb-1">
      <Link
        href={backHref}
        transitionTypes={["nav-back"]}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors py-1 px-2 -ml-2 rounded-lg hover:bg-muted active:scale-95"
      >
        <ArrowLeft className="w-3.5 h-3.5 stroke-[1.8]" />
        <span>{backLabel}</span>
      </Link>

      {title && (
        <h1 className="text-sm font-semibold text-foreground tracking-tight">
          {title}
        </h1>
      )}

      {rightElement ? (
        <div className="flex items-center text-xs text-muted-foreground">
          {rightElement}
        </div>
      ) : (
        // 若無右側元素，保持空區塊確保 Flex 排版平衡
        <div className="w-10" />
      )}
    </header>
  );
}
