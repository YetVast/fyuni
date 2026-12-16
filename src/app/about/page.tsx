import { ArrowRight, CheckCircle2, Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button-variants";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PLATFORM_COPY, PLATFORM_ROADMAP, PLATFORM_TERMINOLOGY } from "@/data/platform";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "About FYUni",
  description:
    "Learn about FYUni within the FYUniverse ecosystem by Yet Vast Solutions, GoLoc embedded Fyugos, izuzu guest play, platform terminology, and the V0.1-to-Future roadmap.",
  alternates: {
    canonical: "/about",
  },
  openGraph: {
    title: "About FYUni — Digital Fyugo Platform",
    description:
      "Product identity, FYUniverse context, GoLoc discovery, izuzu guest access, terminology, and roadmap for FYUni.",
    siteName: "FYUni",
    type: "website",
    url: "/about",
  },
  twitter: {
    card: "summary",
    title: "About FYUni — Digital Fyugo Platform",
    description:
      "Product identity, FYUniverse context, GoLoc discovery, izuzu guest access, terminology, and roadmap for FYUni.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function AboutPage() {
  return (
    <>
      <section className="border-b border-border bg-background py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="max-w-3xl space-y-5">
            <Badge tone="accent">Product Overview</Badge>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {PLATFORM_COPY.about.heading}
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
              {PLATFORM_COPY.about.summary}
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {PLATFORM_COPY.about.platformArchitectureNote}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/fyugos"
                className={cn(buttonVariants({ variant: "primary", size: "md" }))}
              >
                <span>Explore Fyugos</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/fyugos/1s2d"
                className={cn(buttonVariants({ variant: "accent", size: "md" }))}
              >
                <span>Go Fyugo: 1s2d</span>
              </Link>
              <Link
                href="/fyugos/ultimate-tic-tac-toe"
                className={cn(buttonVariants({ variant: "secondary", size: "md" }))}
              >
                <span>Go Fyugo: Ultimate Tic-Tac-Toe</span>
              </Link>
              <Link
                href="/fyugos/pandhidoku"
                className={cn(buttonVariants({ variant: "secondary", size: "md" }))}
              >
                <span>Go Fyugo: Pandhidoku</span>
              </Link>
              <Link href="/" className={cn(buttonVariants({ variant: "outline", size: "md" }))}>
                <span>Back to Home</span>
              </Link>
            </div>
          </div>

          <div className="mt-10 rounded-[var(--radius)] border border-brand-border bg-card p-6">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              {PLATFORM_COPY.about.golocHeading}
            </h2>
            <p className="mt-2 max-w-4xl text-sm leading-relaxed text-muted-foreground">
              {PLATFORM_COPY.about.golocSummary}
            </p>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="terminology-heading"
        className="border-b border-border bg-muted/25 py-14"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="space-y-1.5">
            <p className="font-mono text-xs font-medium tracking-wider text-primary uppercase">
              Vocabulary
            </p>
            <h2
              id="terminology-heading"
              className="text-2xl font-semibold tracking-tight text-foreground"
            >
              Platform Terminology
            </h2>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Distinct names keep the FYUni platform, Fyugos, GoLoc discovery, izuzu guest play, and
              future creator tooling clearly separated as FYUni grows.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PLATFORM_TERMINOLOGY.map((entry) => (
              <Card key={entry.term} className="h-full">
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="font-mono text-base">{entry.term}</CardTitle>
                    <Badge tone="neutral">{entry.role}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription>{entry.description}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section
        id="roadmap"
        aria-labelledby="roadmap-heading"
        className="bg-background py-14 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="space-y-1.5">
            <p className="font-mono text-xs font-medium tracking-wider text-primary uppercase">
              Progressive Architecture
            </p>
            <h2
              id="roadmap-heading"
              className="text-2xl font-semibold tracking-tight text-foreground"
            >
              Platform Roadmap
            </h2>
            <p className="max-w-2xl text-sm text-muted-foreground">
              FYUni distinguishes implemented V0 / V0.1 capabilities from future runtime expansion,
              Fyudee identity, and creator milestones.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {PLATFORM_ROADMAP.map((phase) => {
              const isImplemented = phase.status === "implemented";
              return (
                <Card
                  key={phase.version}
                  brandEmphasis={isImplemented}
                  className="flex h-full flex-col"
                >
                  <CardHeader>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-sm font-semibold text-primary">
                        {phase.version}
                      </span>
                      <Badge tone={isImplemented ? "success" : "neutral"}>
                        {isImplemented ? (
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Clock className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{isImplemented ? "Implemented" : "Planned"}</span>
                      </Badge>
                    </div>
                    <CardTitle className="pt-1">{phase.title}</CardTitle>
                    <CardDescription>{phase.summary}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <ul className="space-y-2 text-sm text-muted-foreground">
                      {phase.items.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <span
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
