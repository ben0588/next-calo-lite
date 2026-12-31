import Link from "next/link";

export function Footer() {
  return (
    <footer className="w-full mt-auto py-2.5 pb-[env(safe-area-inset-bottom,0.5rem)] border-t border-border flex flex-col items-center gap-1 shrink-0">
      <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs text-muted-foreground text-center">
        <span>© 2026 CaloLite</span>
        <span>•</span>
        <Link
          href="/tdee"
          transitionTypes={["nav-forward"]}
          className="underline underline-offset-2 hover:text-foreground transition-colors"
        >
          TDEE 計算
        </Link>
        <span>•</span>
        <Link
          href="/privacy"
          transitionTypes={["nav-forward"]}
          className="underline underline-offset-2 hover:text-foreground transition-colors"
        >
          隱私權政策
        </Link>
        <span>•</span>
        <Link
          href="/terms"
          transitionTypes={["nav-forward"]}
          className="underline underline-offset-2 hover:text-foreground transition-colors"
        >
          服務條款
        </Link>
        <span>•</span>
        <a
          href="https://github.com/ben0588"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 hover:text-foreground transition group"
          title="造訪作者 GitHub 個人主頁"
        >
          <span>Crafted by</span>
          <span className="font-medium text-foreground underline underline-offset-2 group-hover:text-primary transition-colors">
            @ben0588
          </span>
        </a>
      </div>
    </footer>
  );
}
