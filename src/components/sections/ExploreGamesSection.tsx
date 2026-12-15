import { FyugoExplorer } from "@/components/games/FyugoExplorer";
import type { Fyugo, FyugoCategoryMeta } from "@/types/fyugo";

export interface ExploreGamesSectionProps {
  fyugos: readonly Fyugo[];
  categories: readonly FyugoCategoryMeta[];
}

export function ExploreGamesSection({ fyugos, categories }: ExploreGamesSectionProps) {
  return (
    <section
      id="explore"
      aria-labelledby="explore-heading"
      className="border-b border-border bg-background py-14 sm:py-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div id="categories" className="space-y-1.5">
          <p className="font-mono text-xs font-medium tracking-wider text-primary uppercase">
            Game Discovery
          </p>
          <h2
            id="explore-heading"
            className="text-2xl font-semibold tracking-tight text-foreground"
          >
            Explore Games
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Browse all showcase Fyugos in the launch catalogue or filter by category to inspect each
            title&apos;s concept and readiness.
          </p>
        </div>

        <div className="mt-8">
          <FyugoExplorer fyugos={fyugos} categories={categories} />
        </div>
      </div>
    </section>
  );
}
