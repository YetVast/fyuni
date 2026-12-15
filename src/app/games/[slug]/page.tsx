import { ArrowLeft, ArrowRight, ChevronRight, Info, Lock, Play } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FyugoCard } from "@/components/games/FyugoCard";
import { FyugoStatusBadge } from "@/components/games/FyugoStatusBadge";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button-variants";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAllFyugos, getFyugoBySlug, getFyugoStatusLabel, getRelatedFyugos } from "@/data/fyugos";
import { cn } from "@/lib/utils";

export interface FyugoDetailPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams(): Array<{ slug: string }> {
  return getAllFyugos().map((fyugo) => ({ slug: fyugo.slug }));
}

export async function generateMetadata({ params }: FyugoDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const fyugo = getFyugoBySlug(slug);

  if (!fyugo) {
    return {
      title: "Fyugo Not Found",
      description: "The requested Fyugo entry could not be found on FYUni.",
    };
  }

  return {
    title: fyugo.name,
    description: `${fyugo.description} (${fyugo.category} · ${getFyugoStatusLabel(fyugo.status)} on FYUni)`,
    openGraph: {
      title: `${fyugo.name} — FYUni`,
      description: fyugo.description,
      type: "website",
      url: `/games/${fyugo.slug}`,
      images: [
        {
          url: fyugo.artwork,
          alt: fyugo.artworkAlt,
        },
      ],
    },
  };
}

export default async function FyugoDetailPage({ params }: FyugoDetailPageProps) {
  const { slug } = await params;
  const fyugo = getFyugoBySlug(slug);

  if (!fyugo) {
    notFound();
  }

  const relatedFyugos = getRelatedFyugos(fyugo.slug, 3);
  const isPlayable = fyugo.status === "playable";
  const statusLabel = getFyugoStatusLabel(fyugo.status);

  return (
    <>
      <section className="border-b border-border bg-background py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-xs">
            <Link
              href="/"
              className="text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            <Link
              href="/games"
              className="text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Explore Games
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            <Link
              href={`/games?category=${fyugo.categorySlug}`}
              className="text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {fyugo.category}
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            <span aria-current="page" className="font-medium text-foreground">
              {fyugo.name}
            </span>
          </nav>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-7">
              <div className="relative aspect-video w-full overflow-hidden rounded-[var(--radius)] border border-brand-border bg-muted">
                <Image
                  src={fyugo.artwork}
                  alt={fyugo.artworkAlt}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover"
                />
              </div>
            </div>

            <div className="space-y-6 lg:col-span-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-medium text-muted-foreground">
                    {fyugo.code}
                  </span>
                  <Badge tone="neutral">{fyugo.category}</Badge>
                  <FyugoStatusBadge status={fyugo.status} />
                </div>

                <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  {fyugo.name}
                </h1>
                <p className="text-base leading-relaxed text-muted-foreground">{fyugo.tagline}</p>
              </div>

              <div
                role="status"
                className="rounded-[var(--radius)] border border-border bg-muted/45 p-4 text-sm"
              >
                <div className="flex items-start gap-2.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="font-medium text-foreground">
                      {isPlayable
                        ? "Playable directly inside FYUni"
                        : "Showcase Entry — Not Yet Playable in V0"}
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {isPlayable
                        ? "This Fyugo is live in the shared FYUni runtime."
                        : "This page previews the game concept and platform metadata. In-platform gameplay launches in V1 via the shared FYUni runtime."}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {isPlayable ? (
                  <button
                    type="button"
                    className={cn(buttonVariants({ variant: "primary", size: "lg" }))}
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>Launch Fyugo</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    className={cn(
                      buttonVariants({ variant: "secondary", size: "lg" }),
                      "cursor-not-allowed",
                    )}
                  >
                    <Lock className="h-4 w-4" aria-hidden="true" />
                    <span>Coming Soon · Planned for V1</span>
                  </button>
                )}

                <Link
                  href="/games"
                  className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>All Fyugos</span>
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <h2 className="text-xl font-semibold tracking-tight text-foreground">
                About {fyugo.name}
              </h2>
              <p className="text-base leading-relaxed text-foreground">{fyugo.description}</p>
              <p className="text-sm leading-relaxed text-muted-foreground">{fyugo.overview}</p>
              <div className="rounded-[var(--radius)] border border-border bg-card p-4">
                <p className="font-mono text-xs font-medium text-muted-foreground uppercase">
                  Visual Direction
                </p>
                <p className="mt-1 text-sm text-foreground">{fyugo.visualDirection}</p>
              </div>
            </div>

            <div className="lg:col-span-5">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle>Game Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <dl className="divide-y divide-border text-sm">
                    <div className="flex items-center justify-between gap-4 py-2.5">
                      <dt className="text-muted-foreground">Category</dt>
                      <dd className="font-medium text-foreground">{fyugo.category}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 py-2.5">
                      <dt className="text-muted-foreground">Availability</dt>
                      <dd className="font-medium text-foreground">{statusLabel}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 py-2.5">
                      <dt className="text-muted-foreground">Playable Now</dt>
                      <dd className="font-mono text-xs text-foreground">
                        {isPlayable ? "Yes" : "No (Showcase Entry)"}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 py-2.5">
                      <dt className="text-muted-foreground">Player Mode</dt>
                      <dd className="text-foreground">{fyugo.playerMode}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 py-2.5">
                      <dt className="text-muted-foreground">Session Format</dt>
                      <dd className="text-foreground">{fyugo.sessionStyle}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 py-2.5">
                      <dt className="text-muted-foreground">Execution Environment</dt>
                      <dd className="text-right font-mono text-xs text-foreground">
                        {fyugo.runtimeTarget}
                      </dd>
                    </div>
                  </dl>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="related-heading" className="bg-muted/25 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="flex items-center justify-between gap-4">
            <h2
              id="related-heading"
              className="text-xl font-semibold tracking-tight text-foreground"
            >
              More Fyugos on FYUni
            </h2>
            <Link
              href={`/games?category=${fyugo.categorySlug}`}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <span>Filter {fyugo.category}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedFyugos.map((item) => (
              <FyugoCard key={item.id} fyugo={item} featured={item.featured} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
