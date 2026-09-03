import Link from "next/link";

export function Footer() {
  return (
    <footer className="w-full mt-auto py-3 pb-[env(safe-area-inset-bottom,0.5rem)] border-t border-border flex flex-col items-center gap-1.5 shrink-0">
      <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs text-muted-foreground text-center">
        <span>© 2026 CaloLite. 極簡無負擔熱量日記.</span>
        <span>•</span>
        <Link
          href="/privacy"
          rel="noopener noreferrer"
          className="underline hover:text-foreground transition"
        >
          隱私權政策
        </Link>
      </div>
    </footer>
  );
}
