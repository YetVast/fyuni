import { FyugoExplorer } from "@/components/games/FyugoExplorer";
import type { Fyugo } from "@/types/fyugo";

export interface ExploreFyugosSectionProps {
  fyugos: readonly Fyugo[];
}

export function ExploreFyugosSection({ fyugos }: ExploreFyugosSectionProps) {
  return (
    <section
      id="explore"
      aria-labelledby="explore-heading"
      className="border-b border-border bg-background py-14 sm:py-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="space-y-1.5">
          <p className="font-mono text-xs font-medium tracking-wider text-primary uppercase">
            Fyugo Discovery
          </p>
          <h2
            id="explore-heading"
            className="text-2xl font-semibold tracking-tight text-foreground"
          >
            Explore Fyugos
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Browse every Fyugo in the FYUni catalogue or enable GoLoc to focus exclusively on
            embedded, playable experiences.
          </p>
        </div>

        <div className="mt-8">
          <FyugoExplorer fyugos={fyugos} />
        </div>
      </div>
    </section>
  );
}
