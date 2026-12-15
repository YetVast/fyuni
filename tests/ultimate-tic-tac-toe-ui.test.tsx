import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import UltimateTicTacToePage from "@/app/fyugos/ultimate-tic-tac-toe/page";
import { UltimateTicTacToeConsole } from "@/components/fyugos/ultimate-tic-tac-toe/UltimateTicTacToeConsole";
import * as aiModule from "@/lib/fyugos/ultimate-tic-tac-toe/ai";

import { evaluateMacroBoard, evaluateMicroBoard } from "@/lib/fyugos/ultimate-tic-tac-toe/rules";
import type { MicroBoardCells, UltimateMatchState } from "@/lib/fyugos/ultimate-tic-tac-toe/types";

function makeBoard(pattern: string): MicroBoardCells {
  return Array.from(pattern).map((ch) => (ch === "X" || ch === "O" ? ch : null));
}

function getCell(boardIndex: number, cellIndex: number): HTMLButtonElement {
  const cell = document.querySelector<HTMLButtonElement>(
    `button[data-board="${boardIndex}"][data-cell="${cellIndex}"]`,
  );
  if (!cell) {
    throw new Error(`Missing cell button (${boardIndex}, ${cellIndex})`);
  }
  return cell;
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Ultimate Tic-Tac-Toe Fyugo interface and integration", () => {
  it("renders standardized centered title row, far-right Info popover, mode selection, and Go gate without Exit/izuzu controls", () => {
    render(<UltimateTicTacToePage />);

    const heading = screen.getByRole("heading", { level: 1, name: "Ultimate Tic-Tac-Toe" });
    expect(heading).toBeInTheDocument();
    expect(heading.closest("div")).toHaveClass("text-center");
    expect(screen.getByText("The Ultimate Strategy Challenge")).toBeInTheDocument();

    const infoBtn = screen.getByRole("button", { name: "Instructions" });
    expect(infoBtn).toHaveClass("justify-self-end");

    fireEvent.click(infoBtn);
    expect(screen.getByText("How to Play")).toBeInTheDocument();
    fireEvent.click(infoBtn);
    expect(screen.queryByText("How to Play")).not.toBeInTheDocument();

    // Prohibited gameplay chrome must be absent
    expect(screen.queryByRole("link", { name: /Exit Fyugo/i })).not.toBeInTheDocument();
    expect(screen.queryByText("izuzu")).not.toBeInTheDocument();

    // Mode selection offers exact two modes and does not start match until Go is clicked
    const modeRadios = screen.getAllByRole("radio");
    expect(modeRadios).toHaveLength(2);
    expect(screen.getByRole("radio", { name: /1 Fyudee/i })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /2 Fyudees/i })).toBeInTheDocument();
    expect(
      screen.queryByLabelText("Ultimate Tic-Tac-Toe 3 by 3 macro board"),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(screen.getByLabelText("Ultimate Tic-Tac-Toe 3 by 3 macro board")).toBeInTheDocument();
    expect(document.querySelectorAll("button[data-board][data-cell]")).toHaveLength(81);
  });

  it("supports 1 Fyudee mode (human X vs computer O), shows thinking feedback, enforces forced boards, and cancels stale AI moves on restart", () => {
    vi.useFakeTimers();
    const aiSpy = vi
      .spyOn(aiModule, "chooseComputerMove")
      .mockReturnValue({ boardIndex: 2, cellIndex: 4 });

    render(<UltimateTicTacToeConsole aiDelayMs={200} />);

    // Start in 1 Fyudee mode
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(screen.getByText("Mode: 1 Fyudee")).toBeInTheDocument();
    expect(screen.getByText("You (Fyudee)")).toBeInTheDocument();
    expect(screen.getByText("Computer (Second Fyudee)")).toBeInTheDocument();
    expect(screen.getByText("Turn: You (Fyudee) (X)")).toBeInTheDocument();

    // Macro board uses responsive grid & square cell layout without horizontal overflow
    const macroRegion = screen.getByLabelText("Ultimate Tic-Tac-Toe 3 by 3 macro board");
    expect(macroRegion).toHaveClass("grid", "w-full", "grid-cols-3");
    expect(getCell(0, 0)).toHaveClass("aspect-square", "w-full");

    // Human X plays board 0, cell 2 -> forces board 2, triggers AI thinking
    fireEvent.click(getCell(0, 2));
    expect(screen.getByText("Computer is thinking (O)...")).toBeInTheDocument();
    expect(getCell(2, 0)).toBeDisabled(); // Locked while AI thinks

    act(() => {
      vi.advanceTimersByTime(200);
    });

    expect(aiSpy).toHaveBeenCalledTimes(1);
    // AI played (2, 4) -> forces board 4 for human X
    expect(getCell(2, 4)).toHaveAttribute("aria-label", expect.stringContaining(": O"));
    expect(screen.getByText("Turn: You (Fyudee) (X)")).toBeInTheDocument();
    expect(document.querySelector('[data-board-index="4"]')).toHaveAttribute(
      "data-board-forced",
      "true",
    );
    expect(getCell(0, 0)).toBeDisabled();
    expect(getCell(4, 0)).not.toBeDisabled();

    // Human plays board 4, cell 3 -> pending AI timer starts; Restart -> Confirm cancels stale AI turn
    fireEvent.click(getCell(4, 3));
    expect(screen.getByText("Computer is thinking (O)...")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Restart" }));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    act(() => {
      vi.advanceTimersByTime(500);
    });

    // Old AI calculation must not mutate reset board; mode stays 1 Fyudee
    expect(aiSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Mode: 1 Fyudee")).toBeInTheDocument();
    expect(screen.getByText("Turn: You (Fyudee) (X)")).toBeInTheDocument();
    expect(getCell(0, 2)).toHaveAttribute("aria-label", expect.stringContaining(": Empty"));
    expect(getCell(4, 3)).toHaveAttribute("aria-label", expect.stringContaining(": Empty"));
  });

  it("supports 2 Fyudees local play with strict alternation, forced-board routing, win panel, and New Match", () => {
    render(<UltimateTicTacToeConsole />);

    fireEvent.click(screen.getByRole("radio", { name: /2 Fyudees/i }));
    fireEvent.click(screen.getByRole("button", { name: "Go" }));

    expect(screen.getByText("Mode: 2 Fyudees")).toBeInTheDocument();
    expect(screen.getByText("Fyudee 1")).toBeInTheDocument();
    expect(screen.getByText("Fyudee 2")).toBeInTheDocument();
    expect(screen.getByText("Turn: Fyudee 1 (X)")).toBeInTheDocument();

    // X wins boards 0, 1, 2 (top macro row) through forced-board routing
    // 1. X (0, 0) -> forces board 0
    fireEvent.click(getCell(0, 0));
    expect(screen.getByText("Turn: Fyudee 2 (O)")).toBeInTheDocument();
    // 2. O (0, 3) -> forces board 3
    fireEvent.click(getCell(0, 3));
    expect(screen.getByText("Turn: Fyudee 1 (X)")).toBeInTheDocument();
    // 3. X (3, 0) -> forces board 0
    fireEvent.click(getCell(3, 0));
    // 4. O (0, 4) -> forces board 4
    fireEvent.click(getCell(0, 4));
    // 5. X (4, 0) -> forces board 0
    fireEvent.click(getCell(4, 0));
    // 6. O (0, 5) -> forces board 5
    fireEvent.click(getCell(0, 5));
    // 7. X (5, 0) -> forces board 0
    fireEvent.click(getCell(5, 0));
    // 8. O (0, 6) -> forces board 6
    fireEvent.click(getCell(0, 6));
    // 9. X (6, 0) -> forces board 0
    fireEvent.click(getCell(6, 0));
    // 10. O (0, 7) -> forces board 7
    fireEvent.click(getCell(0, 7));
    // 11. X (7, 0) -> forces board 0
    fireEvent.click(getCell(7, 0));
    // 12. O (0, 8) -> forces board 8
    fireEvent.click(getCell(0, 8));
    // 13. X (8, 0) -> forces board 0
    fireEvent.click(getCell(8, 0));
    // Wait: board 0 has O at 3,4,5 (O won board 0!). Let's instead play cleanly to win 0,1,2 for X!
    // Let's reset and play deterministic sequence where X wins boards 0, 1, 2:
    fireEvent.click(screen.getByRole("button", { name: "Restart" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    const moves: Array<[number, number]> = [
      // Win board 0 for X (cells 0,1,2) while O plays in boards 1, 2, 3 without winning
      [0, 1], // X -> forces 1
      [1, 0], // O -> forces 0
      [0, 2], // X -> forces 2
      [2, 0], // O -> forces 0
      [0, 0], // X wins board 0! cell 0 -> destination board 0 is won -> O gets FREE CHOICE!
      [6, 1], // O -> forces 1
      [1, 3], // X -> forces 3
      [3, 1], // O -> forces 1
      [1, 4], // X -> forces 4
      [4, 1], // O -> forces 1
      [1, 5], // X wins board 1 (3,4,5)! -> forces 5
      [5, 2], // O -> forces 2
      [2, 6], // X -> forces 6
      [6, 2], // O -> forces 2
      [2, 7], // X -> forces 7
      [7, 2], // O -> forces 2
      [2, 8], // X wins board 2 (6,7,8) and wins macro top row [0,1,2]!
    ];

    for (const [b, c] of moves) {
      fireEvent.click(getCell(b, c));
    }

    expect(screen.getByText("Match Won!")).toBeInTheDocument();
    expect(screen.getByText("Winner: Fyudee 1")).toBeInTheDocument();
    expect(screen.getByText("Mark: X")).toBeInTheDocument();
    expect(document.querySelector('[data-board-index="0"]')).toHaveAttribute(
      "data-board-status",
      "won-x",
    );

    // All cells are disabled after match completion
    expect(getCell(8, 8)).toBeDisabled();

    // New Match resets cleanly and preserves 2 Fyudees mode
    fireEvent.click(screen.getByRole("button", { name: "New Match" }));
    expect(screen.queryByText("Match Won!")).not.toBeInTheDocument();
    expect(screen.getByText("Mode: 2 Fyudees")).toBeInTheDocument();
    expect(screen.getByText("Turn: Fyudee 1 (X)")).toBeInTheDocument();
    expect(getCell(0, 0)).not.toBeDisabled();
  });

  it("displays Match Draw! when all nine micro boards complete with no macro winner and resets via New Match", () => {
    const boards: MicroBoardCells[] = [
      makeBoard("XXX......"),
      makeBoard("OOO......"),
      makeBoard("XXX......"),
      makeBoard("OOO......"),
      makeBoard("OOO......"),
      makeBoard("XXX......"),
      makeBoard("XXX......"),
      makeBoard("XXX......"),
      makeBoard("XOXOOXXX."),
    ];
    const microOutcomes = boards.map((board) => evaluateMicroBoard(board));
    const macro = evaluateMacroBoard(microOutcomes);
    const nearDrawState: UltimateMatchState = {
      mode: "two-fyudees",
      boards,
      microOutcomes,
      currentPlayer: "O",
      forcedBoardIndex: 8,
      status: macro.status,
      winner: macro.winner,
      winningMacroLine: macro.winningMacroLine,
      moveCount: 50,
      lastMove: null,
    };

    render(<UltimateTicTacToeConsole initialMatchState={nearDrawState} initialStarted />);

    expect(document.querySelector('[data-board-index="1"]')).toHaveAttribute(
      "data-board-status",
      "won-o",
    );

    // Final move at (8, 8) draws board 8 and completes overall match draw
    fireEvent.click(getCell(8, 8));

    expect(screen.getByText("Match Draw!")).toBeInTheDocument();
    expect(document.querySelector('[data-board-index="8"]')).toHaveAttribute(
      "data-board-status",
      "draw",
    );
    expect(getCell(8, 8)).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "New Match" }));
    expect(screen.queryByText("Match Draw!")).not.toBeInTheDocument();
    expect(screen.getByText("Mode: 2 Fyudees")).toBeInTheDocument();
    expect(screen.getByText("Turn: Fyudee 1 (X)")).toBeInTheDocument();
  });

  it("requests confirmation before switching modes during an active match and preserves progress on Cancel", () => {
    render(<UltimateTicTacToeConsole />);
    fireEvent.click(screen.getByRole("radio", { name: /2 Fyudees/i }));
    fireEvent.click(screen.getByRole("button", { name: "Go" }));

    fireEvent.click(getCell(4, 4));
    const modeSelect = screen.getByLabelText("Playing mode") as HTMLSelectElement;
    fireEvent.change(modeSelect, { target: { value: "one-fyudee" } });

    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(modeSelect.value).toBe("two-fyudees");
    expect(getCell(4, 4)).toHaveAttribute("aria-label", expect.stringContaining(": X"));

    fireEvent.change(modeSelect, { target: { value: "one-fyudee" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
    expect(modeSelect.value).toBe("one-fyudee");
    expect(getCell(4, 4)).toHaveAttribute("aria-label", expect.stringContaining(": Empty"));
  });
});
