import Link from "next/link";
import { FyuniMark } from "@/components/brand/FyuniMark";
import { IzuzuBadge } from "@/components/guest/IzuzuBadge";
import { MobileNav, type NavItem } from "@/components/layout/MobileNav";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export const PRIMARY_NAV_ITEMS: readonly NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Explore Fyugos", href: "/fyugos" },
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
          <span className="text-base font-semibold tracking-tight">FYUni</span>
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
          <Link
            href="/fyugos/1s2d"
            aria-label="Enter GoLoc playable Fyugo as izuzu"
            className="hidden rounded-[var(--radius)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:inline-flex"
          >
            <IzuzuBadge
              showSessionTag={false}
              className="h-10 px-3 transition-colors duration-200 hover:bg-muted"
            />
          </Link>
          <MobileNav items={PRIMARY_NAV_ITEMS} />
        </div>
      </div>
    </header>
  );
}
