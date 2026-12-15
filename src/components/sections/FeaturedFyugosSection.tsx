import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { FyugoCard } from "@/components/games/FyugoCard";
import type { Fyugo } from "@/types/fyugo";

export interface FeaturedFyugosSectionProps {
  fyugos: readonly Fyugo[];
}

export function FeaturedFyugosSection({ fyugos }: FeaturedFyugosSectionProps) {
  return (
    <section
      aria-labelledby="featured-heading"
      className="border-b border-border bg-muted/25 py-14 sm:py-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <p className="font-mono text-xs font-medium tracking-wider text-primary uppercase">
              Curated Selection
            </p>
            <h2
              id="featured-heading"
              className="text-2xl font-semibold tracking-tight text-foreground"
            >
              Featured Fyugos
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Preview upcoming signature titles crafted for the unified FYUni gaming experience.
            </p>
          </div>
          <Link
            href="/games"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span>Browse full catalogue</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {fyugos.map((fyugo) => (
            <FyugoCard key={fyugo.id} fyugo={fyugo} featured priorityImage />
          ))}
        </div>
      </div>
    </section>
  );
}
