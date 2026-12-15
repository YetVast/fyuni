import { Lock } from "lucide-react";
import Link from "next/link";
import { FyuniMark } from "@/components/brand/FyuniMark";
import { MobileNav, type NavItem } from "@/components/layout/MobileNav";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export const PRIMARY_NAV_ITEMS: readonly NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Explore Games", href: "/games" },
  { label: "Categories", href: "/games#categories" },
  { label: "About", href: "/about" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 rounded-[var(--radius)] py-1 text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <FyuniMark />
          <div className="flex items-baseline gap-2">
            <span className="text-base font-semibold tracking-tight">FYUni</span>
            <span className="hidden font-mono text-[11px] text-muted-foreground sm:inline">
              FYUniverse
            </span>
          </div>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
          {PRIMARY_NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex h-9 items-center rounded-[var(--radius)] px-3 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            disabled
            aria-disabled="true"
            title="Fyudee player accounts via Yet Vast Auth are planned for V2"
            className="hidden h-10 cursor-not-allowed items-center gap-2 rounded-[var(--radius)] border border-border bg-muted/60 px-3 text-xs font-medium text-muted-foreground opacity-85 md:inline-flex"
          >
            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Fyudee · V2</span>
          </button>
          <MobileNav items={PRIMARY_NAV_ITEMS} />
        </div>
      </div>
    </header>
  );
}
