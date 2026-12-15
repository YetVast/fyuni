"use client";

import { RotateCcw, Sparkles } from "lucide-react";
import * as React from "react";
import { FyugoCard } from "@/components/games/FyugoCard";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Fyugo, FyugoCategoryMeta, FyugoCategorySlug } from "@/types/fyugo";

export interface FyugoExplorerProps {
  fyugos: readonly Fyugo[];
  categories: readonly FyugoCategoryMeta[];
  initialCategory?: FyugoCategorySlug | "all";
  syncUrl?: boolean;
}

export function FyugoExplorer({
  fyugos,
  categories,
  initialCategory = "all",
  syncUrl = false,
}: FyugoExplorerProps) {
  const [selectedCategory, setSelectedCategory] = React.useState<FyugoCategorySlug | "all">(
    initialCategory,
  );
  const [featuredOnly, setFeaturedOnly] = React.useState(false);

  const handleSelectCategory = (category: FyugoCategorySlug | "all") => {
    setSelectedCategory(category);
    if (syncUrl && typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (category === "all") {
        url.searchParams.delete("category");
      } else {
        url.searchParams.set("category", category);
      }
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
  };

  const handleResetFilters = () => {
    setFeaturedOnly(false);
    handleSelectCategory("all");
  };

  const filteredFyugos = React.useMemo(() => {
    return fyugos.filter((fyugo) => {
      if (selectedCategory !== "all" && fyugo.categorySlug !== selectedCategory) {
        return false;
      }
      if (featuredOnly && !fyugo.featured) {
        return false;
      }
      return true;
    });
  }, [fyugos, selectedCategory, featuredOnly]);

  const activeCategoryName =
    selectedCategory === "all"
      ? "All Categories"
      : (categories.find((cat) => cat.slug === selectedCategory)?.name ?? "All Categories");

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-[var(--radius)] border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Filter Fyugos by category"
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            aria-pressed={selectedCategory === "all"}
            onClick={() => handleSelectCategory("all")}
            className={cn(
              "inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius)] border px-3 text-xs font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              selectedCategory === "all"
                ? "border-transparent bg-primary text-primary-foreground"
                : "border-border bg-background text-foreground hover:bg-muted",
            )}
          >
            <span>All</span>
            <span className="font-mono text-[11px] opacity-80">{fyugos.length}</span>
          </button>

          {categories.map((category) => {
            const isSelected = selectedCategory === category.slug;
            return (
              <button
                key={category.slug}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleSelectCategory(category.slug)}
                className={cn(
                  "inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius)] border px-3 text-xs font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  isSelected
                    ? "border-transparent bg-primary text-primary-foreground"
                    : "border-border bg-background text-foreground hover:bg-muted",
                )}
              >
                <span>{category.name}</span>
                <span className="font-mono text-[11px] opacity-80">{category.count}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <button
            type="button"
            aria-pressed={featuredOnly}
            onClick={() => setFeaturedOnly((prev) => !prev)}
            className={cn(
              "inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius)] border px-3 text-xs font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              featuredOnly
                ? "border-brand-border bg-accent text-accent-foreground"
                : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Featured Only</span>
          </button>

          <span className="font-mono text-xs text-muted-foreground" aria-live="polite">
            {filteredFyugos.length} / {fyugos.length}
          </span>
        </div>
      </div>

      {filteredFyugos.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-[var(--radius)] border border-border bg-card px-6 py-12 text-center">
          <p className="text-sm font-medium text-foreground">
            No Fyugos match {activeCategoryName} with Featured Only enabled.
          </p>
          <p className="max-w-md text-xs text-muted-foreground">
            Reset active discovery filters to browse all six showcase entries across the FYUni
            catalogue.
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
