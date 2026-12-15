import type { Metadata } from "next";
import { OneS2dConsole } from "@/components/fyugos/1s2d/OneS2dConsole";

export const metadata: Metadata = {
  title: "1s2d — Decode the Code",
  description:
    "Play 1s2d — Decode the Code directly inside FYUni as izuzu. Deduce unique 4–7 digit codes or enter 4-letter God Mode using Spot-on and Displaced feedback.",
  openGraph: {
    title: "1s2d — Decode the Code — FYUni",
    description:
      "Embedded playable code-breaking Fyugo in GoLoc with 4–7 digit difficulties, God Mode, and S/D decoding trail.",
    type: "website",
    url: "/fyugos/1s2d",
    images: [
      {
        url: "/images/fyugos/1s2d.jpg",
        alt: "1s2d — Decode the Code cover artwork",
      },
    ],
  },
};

export default function OneS2dPage() {
  return <OneS2dConsole />;
}
