import type { Metadata } from "next";
import { OneS2dConsole } from "@/components/fyugos/1s2d/OneS2dConsole";
import { getFyugoBySlug } from "@/data/fyugos";
import { buildFyugoMetadata } from "@/lib/fyugo-metadata";

const oneS2dFyugo = getFyugoBySlug("1s2d");

export const metadata: Metadata = oneS2dFyugo
  ? buildFyugoMetadata(oneS2dFyugo)
  : {
      title: "1s2d — Decode the Code",
      description:
        "Play 1s2d — Decode the Code directly inside FYUni. Crack hidden 4–6 digit codes or 7-letter God Mode sequences using Spot-on and Displaced clues.",
    };

export default function OneS2dPage() {
  return <OneS2dConsole />;
}
