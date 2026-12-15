import { ArrowRight, Gamepad2, Layers } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { FyugoStatusBadge } from "@/components/games/FyugoStatusBadge";
import { IzuzuEntryCard } from "@/components/guest/IzuzuEntryCard";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button-variants";
import { getFyugoDisplayName, getFyugoHref, getGoLocFyugos, isGoLocEligible } from "@/data/fyugos";
import { PLATFORM_COPY } from "@/data/platform";
import { cn } from "@/lib/utils";
import type { Fyugo } from "@/types/fyugo";

export interface HeroSectionProps {
  fyugos: readonly Fyugo[];
}

export function HeroSection({ fyugos }: HeroSectionProps) {
  const goLocCount = getGoLocFyugos(fyugos).length;

  return (
    <section id="top" className="border-b border-border bg-background py-14 sm:py-20">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-8 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-6 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge tone="accent">{PLATFORM_COPY.hero.eyebrow}</Badge>
            <span className="font-mono text-xs text-muted-foreground">
              {PLATFORM_COPY.hero.platformTag}
            </span>
          </div>

          <h1 className="max-w-xl text-3xl font-semibold tracking-tight text-foreground sm:text-4xl lg:text-5xl lg:leading-[1.12]">
            {PLATFORM_COPY.hero.headline}
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {PLATFORM_COPY.hero.description}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link href="/games" className={cn(buttonVariants({ variant: "primary", size: "lg" }))}>
              <span>{PLATFORM_COPY.hero.primaryCta}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/#about" className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
              <span>{PLATFORM_COPY.hero.secondaryCta}</span>
            </Link>
          </div>

          <IzuzuEntryCard />

          <div className="grid grid-cols-3 gap-4 border-t border-border pt-6">
            <div>
              <p className="font-mono text-lg font-semibold text-foreground">{fyugos.length}</p>
              <p className="text-xs text-muted-foreground">Catalogued Fyugos</p>
            </div>
            <div>
              <p className="font-mono text-lg font-semibold text-foreground">{goLocCount}</p>
              <p className="text-xs text-muted-foreground">GoLoc Playable</p>
            </div>
            <div>
              <p className="font-mono text-lg font-semibold text-foreground">izuzu</p>
              <p className="text-xs text-muted-foreground">Guest Access Ready</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div
            aria-label="FYUni Fyugo catalogue"
            className="rounded-[var(--radius)] border border-brand-border bg-card p-5"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Gamepad2 className="h-4 w-4 text-primary" aria-hidden="true" />
                <span className="font-mono text-xs font-medium text-foreground">
                  FYUni Fyugo Catalogue
                </span>
              </div>
              <span className="rounded-[var(--radius)] border border-brand-border bg-accent px-2 py-0.5 font-mono text-[11px] font-medium text-accent-foreground">
                GoLoc Active
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {fyugos.map((fyugo) => {
                const playable = isGoLocEligible(fyugo);
                return (
                  <Link
                    key={fyugo.id}
                    href={getFyugoHref(fyugo)}
                    className={cn(
                      "group flex items-center gap-3 rounded-[var(--radius)] border p-2.5 transition-colors duration-200 hover:border-brand-border hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      playable
                        ? "border-brand-border bg-secondary/45"
                        : "border-border bg-muted/35",
                    )}
                  >
                    <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded-[calc(var(--radius)-0.125rem)] border border-border bg-background">
                      <Image
                        src={fyugo.artwork}
                        alt={fyugo.artworkAlt}
                        fill
                        priority
                        sizes="80px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground group-hover:underline">
                        {getFyugoDisplayName(fyugo)}
                      </p>
                      <p className="truncate font-mono text-[11px] text-muted-foreground">
                        {playable ? "GoLoc · Playable" : fyugo.category}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Embedded GoLoc playability live with 1s2d</span>
              </span>
              <FyugoStatusBadge status="playable" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
