import Link from "next/link";
import { FyuniMark } from "@/components/brand/FyuniMark";
import { getFyugoDisplayName, getFyugoHref } from "@/data/fyugos";
import { PLATFORM_COPY } from "@/data/platform";
import type { Fyugo } from "@/types/fyugo";

export interface SiteFooterProps {
  fyugos: readonly Fyugo[];
}

export function SiteFooter({ fyugos }: SiteFooterProps) {
  return (
    <footer className="border-t border-border bg-muted/40">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="space-y-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 rounded-[var(--radius)] text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <FyuniMark className="h-7 w-7" />
              <span className="text-base font-semibold tracking-tight">FYUni</span>
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
              {PLATFORM_COPY.footer.description}
            </p>
            <p className="font-mono text-xs text-muted-foreground">Yet Vast Solutions · FYUni</p>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-wider text-foreground uppercase">
              Platform
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href="/"
                  className="text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/fyugos"
                  className="text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Explore Fyugos
                </Link>
              </li>
              <li>
                <Link
                  href="/fyugos/1s2d"
                  className="text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  1s2d — Decode the Code
                </Link>
              </li>
              <li>
                <Link
                  href="/fyugos/ultimate-tic-tac-toe"
                  className="text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Ultimate Tic-Tac-Toe
                </Link>
              </li>
              <li>
                <Link
                  href="/fyugos/pandhidoku"
                  className="text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Pandhidoku
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  About FYUni
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-wider text-foreground uppercase">
              Fyugos
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {fyugos.map((fyugo) => (
                <li key={fyugo.slug}>
                  <Link
                    href={getFyugoHref(fyugo)}
                    className="text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {getFyugoDisplayName(fyugo)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-wider text-foreground uppercase">
              Platform Status
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {PLATFORM_COPY.footer.statusNote}
            </p>
            <p className="mt-3 font-mono text-xs text-muted-foreground">
              GoLoc Active · 3 Playable Fyugos
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} Yet Vast Solutions. All rights reserved.</p>
          <p>FYUni is the digital platform of FYUniverse by Yet Vast Solutions.</p>
        </div>
      </div>
    </footer>
  );
}
