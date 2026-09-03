import Link from 'next/link';

interface NavLinkProps {
  href: string;
  active?: boolean;
  children: React.ReactNode;
}

export function NavLink(props: NavLinkProps) {
  function getClasses(): string {
    const base = 'flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition';
    if (props.active) {
      return `${base} bg-muted text-foreground`;
    }
    return `${base} text-muted-foreground hover:bg-muted/60 hover:text-foreground`;
  }

  return (
    <Link href={props.href} className={getClasses()}>
      {props.children}
    </Link>
  );
}