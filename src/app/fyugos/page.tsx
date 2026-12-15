import type { Metadata } from "next";
import { FyugoExplorer } from "@/components/games/FyugoExplorer";
import { IzuzuEntryCard } from "@/components/guest/IzuzuEntryCard";
import { Badge } from "@/components/ui/badge";
import { getAllFyugos } from "@/data/fyugos";

export const metadata: Metadata = {
  title: "Explore Fyugos",
  description:
    "Browse the FYUni Fyugo catalogue and toggle GoLoc to launch embedded playable experiences directly in your browser.",
  alternates: {
    canonical: "/fyugos",
  },
  openGraph: {
    title: "Explore Fyugos — FYUni",
    description:
      "Discover playable GoLoc Fyugos and upcoming interactive experiences on the FYUni platform.",
    siteName: "FYUni",
    type: "website",
    url: "/fyugos",
  },
  twitter: {
    card: "summary",
    title: "Explore Fyugos — FYUni",
    description:
      "Discover playable GoLoc Fyugos and upcoming interactive experiences on the FYUni platform.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function ExploreFyugosPage() {
  const allFyugos = getAllFyugos();

  return (
    <section className="bg-background py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="space-y-3">
          <Badge tone="accent">Fyugo Discovery</Badge>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Explore Fyugos
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
            Browse every Fyugo on FYUni. Enable GoLoc to filter for embedded, playable experiences
            ready for instant izuzu sessions.
          </p>
        </div>

        <IzuzuEntryCard compact className="mt-6" />

        <div className="mt-8">
          <FyugoExplorer fyugos={allFyugos} />
        </div>
      </div>
    </section>
  );
}
