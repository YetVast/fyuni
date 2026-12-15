import type { Metadata } from "next";
import { UltimateTicTacToeConsole } from "@/components/fyugos/ultimate-tic-tac-toe/UltimateTicTacToeConsole";
import { getFyugoBySlug } from "@/data/fyugos";
import { buildFyugoMetadata } from "@/lib/fyugo-metadata";

const ultimateFyugo = getFyugoBySlug("ultimate-tic-tac-toe");

export const metadata: Metadata = ultimateFyugo
  ? buildFyugoMetadata(ultimateFyugo)
  : {
      title: "Ultimate Tic-Tac-Toe — The Ultimate Strategy Challenge",
      description:
        "Play Ultimate Tic-Tac-Toe inside FYUni. Outsmart the AI in 1 Fyudee mode or challenge another player locally across nine tactical 3×3 micro boards.",
    };

export default function UltimateTicTacToePage() {
  return <UltimateTicTacToeConsole />;
}
