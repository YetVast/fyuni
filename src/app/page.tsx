import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button-variants";
import { PLATFORM_COPY } from "@/data/platform";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: {
    absolute: "FYUniverse | Explore Interactive Fyugos on FYUni",
  },
  description:
    "Explore FYUniverse through FYUni: discover interactive Fyugos, play logic and strategy challenges, and enjoy new digital experiences.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "FYUniverse | Explore Interactive Fyugos on FYUni",
    description:
      "Explore FYUniverse through FYUni: discover interactive Fyugos, play logic and strategy challenges, and enjoy new digital experiences.",
    siteName: "FYUni",
    type: "website",
    url: "/",
  },
  twitter: {
    card: "summary",
    title: "FYUniverse | Explore Interactive Fyugos on FYUni",
    description:
      "Explore FYUniverse through FYUni: discover interactive Fyugos, play logic and strategy challenges, and enjoy new digital experiences.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function HomePage() {
  return (
    <section className="flex min-h-[calc(100vh-14rem)] items-center justify-center px-4 py-20 sm:px-8">
      <div className="mx-auto flex max-w-2xl flex-col items-center space-y-6 text-center">
        <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
          {PLATFORM_COPY.hero.headline}
        </h1>

        <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          {PLATFORM_COPY.hero.description}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Link href="/fyugos" className={cn(buttonVariants({ variant: "primary", size: "lg" }))}>
            <span>{PLATFORM_COPY.hero.primaryCta}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link href="/about" className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
            <span>{PLATFORM_COPY.hero.secondaryCta}</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
