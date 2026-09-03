import Link from "next/link";

export function Footer() {
  return (
    <footer className="w-full mt-auto pt-6 pb-4 border-t border-border flex flex-col items-center gap-2">
      <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs text-muted-foreground text-center">
        <span>© 2026 CaloLite. 極簡無負擔熱量日記.</span>
        <span>•</span>
        <Link
          href="/privacy"
          // target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-foreground transition"
        >
          隱私權政策
        </Link>
      </div>
    </footer>
  );
}
