import { ArrowRight, Grid2X2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { FyugoExplorer } from "@/components/games/FyugoExplorer";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { filterFyugosByCategory, getAllFyugos, getFyugoCategories } from "@/data/fyugos";

export const metadata: Metadata = {
  title: "Explore Games",
  description:
    "Browse all showcase Fyugos on FYUni across Puzzle, Memory, Word Game, Strategy, Adventure, and Logic categories.",
  openGraph: {
    title: "Explore Games — FYUni",
    description:
      "Discover upcoming Fyugos across every category on the FYUni digital gaming platform.",
    type: "website",
    url: "/games",
  },
};

export interface GamesPageProps {
  searchParams?: Promise<{ category?: string | string[] }>;
}

export default async function GamesPage({ searchParams }: GamesPageProps) {
  const resolvedParams = searchParams ? await searchParams : {};
  const allFyugos = getAllFyugos();
  const categories = getFyugoCategories();
  const { activeCategory } = filterFyugosByCategory(resolvedParams.category);

  return (
    <>
      <section className="border-b border-border bg-background py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="space-y-3">
            <Badge tone="accent">Game Discovery</Badge>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Explore Games
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
              Discover the initial FYUni showcase catalogue. All six Fyugos below are previewed in
              V0 ahead of shared platform runtime availability in V1.
            </p>
          </div>

          <div className="mt-8">
            <FyugoExplorer
              key={activeCategory}
              fyugos={allFyugos}
              categories={categories}
              initialCategory={activeCategory}
              syncUrl
            />
          </div>
        </div>
      </section>

      <section
        id="categories"
        aria-labelledby="categories-heading"
        className="bg-muted/25 py-14 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="flex items-center gap-2">
            <Grid2X2 className="h-4 w-4 text-primary" aria-hidden="true" />
            <span className="font-mono text-xs font-medium tracking-wider text-primary uppercase">
              Browse by Genre
            </span>
          </div>
          <h2
            id="categories-heading"
            className="mt-2 text-2xl font-semibold tracking-tight text-foreground"
          >
            Categories
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Select a category to filter the FYUni showcase catalogue directly.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <Card
                key={category.slug}
                brandEmphasis={activeCategory === category.slug}
                className="flex h-full flex-col transition-colors duration-200 hover:border-brand-border"
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle>{category.name}</CardTitle>
                    <Badge tone="neutral" className="font-mono">
                      {category.count} {category.count === 1 ? "Fyugo" : "Fyugos"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="flex-1">
                  <CardDescription>{category.description}</CardDescription>
                </CardContent>
                <CardFooter>
                  <Link
                    href={`/games?category=${category.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <span>Filter {category.name}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </CardFooter>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
