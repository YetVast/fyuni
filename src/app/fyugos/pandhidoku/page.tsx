import type { Metadata } from "next";
import { PandhidokuConsole } from "@/components/fyugos/pandhidoku/PandhidokuConsole";
import { getFyugoBySlug } from "@/data/fyugos";
import { buildFyugoMetadata } from "@/lib/fyugo-metadata";

const pandhidokuFyugo = getFyugoBySlug("pandhidoku");

export const metadata: Metadata = pandhidokuFyugo
  ? buildFyugoMetadata(pandhidokuFyugo)
  : {
      title: "Pandhidoku — The Pig Logic Puzzle",
      description:
        "Play Pandhidoku — The Pig Logic Puzzle on FYUni. Place pigs across rows, columns, and irregular coloured regions without touching across 49 ascending levels or random grids.",
    };

export default function PandhidokuPage() {
  return <PandhidokuConsole />;
}
