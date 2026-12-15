"use client";

import { Compass, RotateCcw, Search } from "lucide-react";
import * as React from "react";
import { FyugoCard } from "@/components/games/FyugoCard";
import { Button } from "@/components/ui/button";
import { getGoLocFyugos, isGoLocEligible } from "@/data/fyugos";
import { cn } from "@/lib/utils";
import type { Fyugo } from "@/types/fyugo";

export interface FyugoExplorerProps {
  fyugos: readonly Fyugo[];
  initialGoLocOnly?: boolean;
}

export function FyugoExplorer({ fyugos, initialGoLocOnly = false }: FyugoExplorerProps) {
  const [goLocOnly, setGoLocOnly] = React.useState(initialGoLocOnly);
  const [searchQuery, setSearchQuery] = React.useState("");

  const goLocCount = React.useMemo(() => getGoLocFyugos(fyugos).length, [fyugos]);
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredFyugos = React.useMemo(() => {
    return fyugos.filter((fyugo) => {
      if (goLocOnly && !isGoLocEligible(fyugo)) {
        return false;
      }
      if (normalizedQuery) {
        const searchable = [fyugo.name, fyugo.subtitle ?? "", fyugo.description, fyugo.tagline]
          .join(" ")
          .toLowerCase();
        if (!searchable.includes(normalizedQuery)) {
          return false;
        }
      }
      return true;
    });
  }, [fyugos, goLocOnly, normalizedQuery]);

  const handleResetFilters = () => {
    setGoLocOnly(false);
    setSearchQuery("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-[var(--radius)] border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <button
            type="button"
            aria-pressed={goLocOnly}
            onClick={() => setGoLocOnly((prev) => !prev)}
            className={cn(
              "inline-flex min-h-10 items-center justify-center gap-2 rounded-[var(--radius)] border px-3.5 text-xs font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              goLocOnly
                ? "border-brand-border bg-accent text-accent-foreground"
                : "border-border bg-background text-foreground hover:bg-muted",
            )}
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>GoLoc</span>
            <span className="font-mono text-[11px] opacity-80">{goLocCount}</span>
          </button>

          <div className="relative flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search Fyugos..."
              aria-label="Search Fyugos"
              className="h-10 w-full rounded-[var(--radius)] border border-input bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <span className="text-xs text-muted-foreground">
            {goLocOnly ? "Showing embedded playable Fyugos" : "Full FYUni catalogue"}
          </span>
          <span className="font-mono text-xs text-muted-foreground" aria-live="polite">
            {filteredFyugos.length} / {fyugos.length}
          </span>
        </div>
      </div>

      {filteredFyugos.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-[var(--radius)] border border-border bg-card px-6 py-12 text-center">
          <p className="text-sm font-medium text-foreground">
            {goLocOnly && !normalizedQuery
              ? "No embedded playable Fyugos are currently available in GoLoc."
              : "No Fyugos match your current discovery filters."}
          </p>
          <p className="max-w-md text-xs text-muted-foreground">
            Reset active discovery filters to browse all entries across the FYUni catalogue.
          </p>
          <Button type="button" variant="secondary" size="sm" onClick={handleResetFilters}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Filters</span>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredFyugos.map((fyugo) => (
            <FyugoCard key={fyugo.id} fyugo={fyugo} featured={fyugo.featured} />
          ))}
        </div>
      )}
    </div>
  );
}
