import { ArrowRight, Compass } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button-variants";
import { PLATFORM_COPY, PLATFORM_TERMINOLOGY } from "@/data/platform";
import { cn } from "@/lib/utils";

export function AboutSection() {
  const coreTerms = PLATFORM_TERMINOLOGY.slice(0, 4);

  return (
    <section id="about" aria-labelledby="about-heading" className="bg-muted/25 py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-6">
            <Badge tone="primary">Platform Foundation</Badge>
            <h2
              id="about-heading"
              className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
            >
              {PLATFORM_COPY.about.heading}
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              {PLATFORM_COPY.about.summary}
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {PLATFORM_COPY.about.platformArchitectureNote}
            </p>
            <div className="pt-2">
              <Link
                href="/about"
                className={cn(buttonVariants({ variant: "outline", size: "md" }))}
              >
                <span>Read Roadmap &amp; Ecosystem Guide</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <div className="rounded-[var(--radius)] border border-brand-border bg-card p-6">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-primary" aria-hidden="true" />
                <h3 className="text-base font-semibold tracking-tight text-foreground">
                  {PLATFORM_COPY.about.ecosystemHeading}
                </h3>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {PLATFORM_COPY.about.ecosystemSummary}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {coreTerms.map((entry) => (
                <div
                  key={entry.term}
                  className="rounded-[var(--radius)] border border-border bg-card p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-semibold text-foreground">
                      {entry.term}
                    </span>
                    <span className="text-xs text-muted-foreground">{entry.role}</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    {entry.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
