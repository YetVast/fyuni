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

    // Standardized YVS yellow centered title row with Indigo-Violet border
    const heading = screen.getByRole("heading", { level: 1, name: "Ultimate Tic-Tac-Toe" });
    expect(heading).toBeInTheDocument();
    expect(heading).toHaveClass("text-yetvast-yellow", "border-yetvast-indigo");
    expect(heading.closest("div")).toHaveClass("text-center");
    expect(screen.getByText("The Ultimate Strategy Challenge")).toBeInTheDocument();

    const infoBtn = screen.getByRole("button", { name: "Instructions" });
    const statsBtn = screen.getByRole("button", { name: "Statistics" });
    expect(infoBtn).toHaveClass("justify-self-start");
    expect(statsBtn).toHaveClass("justify-self-end");
    expect(
      infoBtn.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      heading.compareDocumentPosition(statsBtn) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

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

    // Start in 1 Fyudee mode (skips name-entry popup)
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(screen.queryByRole("heading", { name: "Meet the Fyudees" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Mode:/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Mark\s*[XO]/i)).not.toBeInTheDocument();
    expect(screen.getByText("You (Fyudee)")).toBeInTheDocument();
    expect(screen.getByText("Fyudee X")).toBeInTheDocument();
    expect(screen.getByText("Computer (Second Fyudee)")).toBeInTheDocument();
    expect(screen.getByText("Fyudee O")).toBeInTheDocument();

    const turnIndicator = screen.getByTestId("uttt-turn-indicator");
    expect(turnIndicator).toHaveTextContent("You (Fyudee) — Fyudee X's Turn");
    const cardsContainer = document.querySelector('[data-player-card="O"]')!;
    const destinationEl = screen.getByTestId("uttt-destination-instruction");
    const macroRegion = screen.getByLabelText("Ultimate Tic-Tac-Toe 3 by 3 macro board");

    // Verify visual order: identity cards -> current turn indicator -> destination instruction -> macro board
    expect(
      cardsContainer.compareDocumentPosition(turnIndicator) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      turnIndicator.compareDocumentPosition(destinationEl) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      destinationEl.compareDocumentPosition(macroRegion) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    // Macro board uses responsive grid & square cell layout without horizontal overflow
    expect(macroRegion).toHaveClass("grid", "w-full", "grid-cols-3");
    expect(getCell(0, 0)).toHaveClass("aspect-square", "w-full");

    // Human X plays board 0, cell 2 -> forces board 2, triggers AI thinking
    fireEvent.click(getCell(0, 2));
    expect(
      screen.getByText("Computer (Second Fyudee) is thinking — Fyudee O's Turn"),
    ).toBeInTheDocument();
    expect(getCell(2, 0)).toBeDisabled(); // Locked while AI thinks

    act(() => {
      vi.advanceTimersByTime(200);
    });

    expect(aiSpy).toHaveBeenCalledTimes(1);
    // AI played (2, 4) -> forces board 4 for human X
    expect(getCell(2, 4)).toHaveAttribute("aria-label", expect.stringContaining(": O"));
    expect(screen.getByTestId("uttt-turn-indicator")).toHaveTextContent(
      "You (Fyudee) — Fyudee X's Turn",
    );
    expect(document.querySelector('[data-board-index="4"]')).toHaveAttribute(
      "data-board-forced",
      "true",
    );
    expect(getCell(0, 0)).toBeDisabled();
    expect(getCell(4, 0)).not.toBeDisabled();

    // Human plays board 4, cell 3 -> pending AI timer starts; Restart -> Confirm cancels stale AI turn
    fireEvent.click(getCell(4, 3));
    expect(
      screen.getByText("Computer (Second Fyudee) is thinking — Fyudee O's Turn"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Restart" }));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    act(() => {
      vi.advanceTimersByTime(500);
    });

    // Old AI calculation must not mutate reset board; mode stays 1 Fyudee
    expect(aiSpy).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Mode:/i)).not.toBeInTheDocument();
    expect(screen.getByTestId("uttt-turn-indicator")).toHaveTextContent(
      "You (Fyudee) — Fyudee X's Turn",
    );
    expect(getCell(0, 2)).toHaveAttribute("aria-label", expect.stringContaining(": Empty"));
    expect(getCell(4, 3)).toHaveAttribute("aria-label", expect.stringContaining(": Empty"));
  });

  it("requires Meet the Fyudees name validation in 2 Fyudees mode, displays custom names in cards/turns/win, and supports Back", () => {
    render(<UltimateTicTacToeConsole />);

    fireEvent.click(screen.getByRole("radio", { name: /2 Fyudees/i }));
    fireEvent.click(screen.getByRole("button", { name: "Go" }));

    // Popup opens before match starts
    expect(screen.getByRole("heading", { name: "Meet the Fyudees" })).toBeInTheDocument();
    expect(
      screen.queryByLabelText("Ultimate Tic-Tac-Toe 3 by 3 macro board"),
    ).not.toBeInTheDocument();

    // Back returns to mode selection without starting
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.queryByRole("heading", { name: "Meet the Fyudees" })).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText("Ultimate Tic-Tac-Toe 3 by 3 macro board"),
    ).not.toBeInTheDocument();

    // Reopen and validate empty, max-length, and duplicate names
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    const f1Input = screen.getByLabelText(/Fyudee 1 Name/i);
    const f2Input = screen.getByLabelText(/Fyudee 2 Name/i);

    fireEvent.change(f1Input, { target: { value: "   " } });
    fireEvent.change(f2Input, { target: { value: "Maya" } });
    fireEvent.click(screen.getByRole("button", { name: "Start Match" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/enter names for both/i);

    fireEvent.change(f1Input, { target: { value: "A".repeat(25) } });
    fireEvent.click(screen.getByRole("button", { name: "Start Match" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/24 characters or fewer/i);

    fireEvent.change(f1Input, { target: { value: "  Maya  " } });
    fireEvent.change(f2Input, { target: { value: "maya" } });
    fireEvent.click(screen.getByRole("button", { name: "Start Match" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/two distinct names/i);

    // Valid trimmed names start the match and assign Fyudee 1 -> X, Fyudee 2 -> O
    fireEvent.change(f1Input, { target: { value: "  Aria  " } });
    fireEvent.change(f2Input, { target: { value: "  Milo  " } });
    fireEvent.click(screen.getByRole("button", { name: "Start Match" }));

    expect(screen.queryByRole("heading", { name: "Meet the Fyudees" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Mode:/i)).not.toBeInTheDocument();
    expect(screen.getByText("Aria")).toBeInTheDocument();
    expect(screen.getByText("Milo")).toBeInTheDocument();
    expect(screen.getByText("Fyudee X")).toBeInTheDocument();
    expect(screen.getByText("Fyudee O")).toBeInTheDocument();
    expect(screen.getByTestId("uttt-turn-indicator")).toHaveTextContent("Aria — Fyudee X's Turn");

    // 1. X (0, 0) -> switches turn to Milo (Fyudee O)
    fireEvent.click(getCell(0, 0));
    expect(screen.getByTestId("uttt-turn-indicator")).toHaveTextContent("Milo — Fyudee O's Turn");
    // 2. O (0, 3) -> back to Aria (Fyudee X)
    fireEvent.click(getCell(0, 3));
    expect(screen.getByTestId("uttt-turn-indicator")).toHaveTextContent("Aria — Fyudee X's Turn");

    // Reset and play deterministic sequence where Aria (X) wins boards 0, 1, 2
    fireEvent.click(screen.getByRole("button", { name: "Restart" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    const moves: Array<[number, number]> = [
      [0, 1],
      [1, 0],
      [0, 2],
      [2, 0],
      [0, 0],
      [6, 1],
      [1, 3],
      [3, 1],
      [1, 4],
      [4, 1],
      [1, 5],
      [5, 2],
      [2, 6],
      [6, 2],
      [2, 7],
      [7, 2],
      [2, 8],
    ];

    for (const [b, c] of moves) {
      fireEvent.click(getCell(b, c));
    }

    expect(screen.getByText("Match Won!")).toBeInTheDocument();
    expect(screen.getByText("Winner: Aria")).toBeInTheDocument();
    expect(screen.getAllByText("Fyudee X").length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText(/Mark\s*[XO]/i)).not.toBeInTheDocument();
    expect(document.querySelector('[data-board-index="0"]')).toHaveAttribute(
      "data-board-status",
      "won-x",
    );

    // All cells are disabled after match completion
    expect(getCell(8, 8)).toBeDisabled();

    // New Match resets cleanly and preserves 2 Fyudees mode + names
    fireEvent.click(screen.getByRole("button", { name: "New Match" }));
    expect(screen.queryByText("Match Won!")).not.toBeInTheDocument();
    expect(screen.getByTestId("uttt-turn-indicator")).toHaveTextContent("Aria — Fyudee X's Turn");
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
    expect(screen.queryByText(/Mode:/i)).not.toBeInTheDocument();
    expect(screen.getByTestId("uttt-turn-indicator")).toHaveTextContent(
      "Fyudee 1 — Fyudee X's Turn",
    );
  });

  it("requests confirmation before switching modes during an active match and preserves progress on Cancel", () => {
    render(<UltimateTicTacToeConsole />);
    fireEvent.click(screen.getByRole("radio", { name: /2 Fyudees/i }));
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    fireEvent.change(screen.getByLabelText(/Fyudee 1 Name/i), { target: { value: "Zoe" } });
    fireEvent.change(screen.getByLabelText(/Fyudee 2 Name/i), { target: { value: "Kai" } });
    fireEvent.click(screen.getByRole("button", { name: "Start Match" }));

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
