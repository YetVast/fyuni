import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PlayerAuthProvider } from "@/components/auth/PlayerAuthProvider";
import { OneS2dConsole } from "@/components/fyugos/1s2d/OneS2dConsole";
import { PandhidokuConsole } from "@/components/fyugos/pandhidoku/PandhidokuConsole";
import { UltimateTicTacToeConsole } from "@/components/fyugos/ultimate-tic-tac-toe/UltimateTicTacToeConsole";
import * as oneS2dEngine from "@/lib/fyugos/1s2d/engine";
import {
  adaptPandhidokuHistoryRecord,
  adaptUltimateHistoryRecord,
} from "@/lib/fyudee-stats/history-adapters";
import { getAscendingLevelSpec } from "@/lib/fyugos/pandhidoku/config";
import { generateAscendingPuzzle, generateUniquePuzzle } from "@/lib/fyugos/pandhidoku/generator";
import type { FyudeeIdentity } from "@/types/auth";
import type {
  FyudeeGoHistoryDto,
  FyudeeGoHistorySummaryDto,
  FyudeeHistoryApiResponse,
  FyudeeHistoryDetailApiResponse,
} from "@/types/fyudee-stats";

const AUTH_USER: FyudeeIdentity = {
  yvUserId: "yv_usr_history_tester",
  displayName: "Grace Hopper",
  email: "grace@example.com",
  provider: "google",
  expiresAt: "2030-01-01T00:00:00.000Z",
};

function authSessionResponse() {
  return new Response(
    JSON.stringify({
      authenticated: true,
      playerType: "fyudee",
      user: AUTH_USER,
      csrfToken: "csrf-history-test",
    }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
}

function enter1s2dSequence(sequence: string) {
  const boxes = screen.getAllByRole("textbox");
  for (let i = 0; i < sequence.length; i += 1) {
    fireEvent.change(boxes[i]!, { target: { value: sequence[i]! } });
  }
}

describe("FYUni Two-Stage FyudeeGo History & Read-Only Replay across all Fyugos", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("1s2d: renders compact Stage 1 list, loads Stage 2 read-only God Mode replay, preserves pagination & active game, and blocks stale async responses", async () => {
    vi.spyOn(oneS2dEngine, "generateSecretCode").mockReturnValue("5234");

    const summaryItems: FyudeeGoHistorySummaryDto[] = Array.from({ length: 9 }, (_, idx) => {
      const num = 9 - idx;
      const iso = new Date(Date.UTC(2026, 11, 17, 10, 0, num)).toISOString();
      const isGod = num === 9;
      const isRevealed = num === 8;
      return {
        historyId: `1s2d_yv_usr_history_tester_2026121710000${num}`,
        playId: `play-1s2d-${num}`,
        fyudeeId: AUTH_USER.yvUserId,
        fyugoId: "1s2d",
        startedAt: iso,
        completedAt: iso,
        timeTaken: isGod ? 65 : 20 + num,
        result: isRevealed ? "revealed" : "won",
        gameVersion: "1.0.0",
        createdAt: iso,
        details: {
          difficultyId: isGod ? "god" : "easy",
          difficultyName: isGod ? "God Mode" : "Easy",
          codeLength: isGod ? 7 : 4,
          attemptCount: isGod ? 3 : 2,
          ...(isRevealed ? {} : { crackedAttemptNumber: isGod ? 3 : 2 }),
        },
      };
    });

    const godFullRecord: FyudeeGoHistoryDto = {
      historyId: summaryItems[0]!.historyId,
      playId: summaryItems[0]!.playId,
      fyudeeId: AUTH_USER.yvUserId,
      fyugoId: "1s2d",
      startedAt: summaryItems[0]!.startedAt,
      completedAt: summaryItems[0]!.completedAt,
      timeTaken: 65,
      result: "won",
      gameVersion: "1.0.0",
      createdAt: summaryItems[0]!.createdAt,
      details: {
        difficultyId: "god",
        difficultyName: "God Mode",
        codeLength: 7,
        attemptCount: 3,
        crackedAttemptNumber: 3,
        revealedSecret: "ABCDEFG",
        attempts: [
          { attemptNumber: 1, guess: "HIJKLMN", spotOn: 0, displaced: 0, result: "0S0D" },
          { attemptNumber: 2, guess: "ABCXYZW", spotOn: 3, displaced: 0, result: "3S0D" },
          { attemptNumber: 3, guess: "ABCDEFG", spotOn: 7, displaced: 0, result: "7S0D" },
        ],
      },
    };

    const revealedFullRecord: FyudeeGoHistoryDto = {
      historyId: summaryItems[1]!.historyId,
      playId: summaryItems[1]!.playId,
      fyudeeId: AUTH_USER.yvUserId,
      fyugoId: "1s2d",
      startedAt: summaryItems[1]!.startedAt,
      completedAt: summaryItems[1]!.completedAt,
      timeTaken: 28,
      result: "revealed",
      gameVersion: "1.0.0",
      createdAt: summaryItems[1]!.createdAt,
      details: {
        difficultyId: "easy",
        difficultyName: "Easy",
        codeLength: 4,
        attemptCount: 2,
        revealedSecret: "9876",
        attempts: [
          { attemptNumber: 1, guess: "1234", spotOn: 0, displaced: 0, result: "0S0D" },
          { attemptNumber: 2, guess: "5071", spotOn: 1, displaced: 0, result: "1S0D" },
        ],
      },
    };

    let listFetchCount = 0;
    let godDetailFetchCount = 0;
    let completeCalls = 0;
    let resolveSlowGodFetch!: (res: Response) => void;
    let failFirstRevealedFetch = true;

    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      const url = typeof input === "string" ? input : input.toString();

      if (url === "/api/auth/session") {
        return authSessionResponse();
      }
      if (url === "/api/fyugos/1s2d/plays/start") {
        return new Response(
          JSON.stringify({
            ok: true,
            playId: "live-round-1",
            playToken: "tok-1",
            startedAt: "2026-12-17T11:00:00.000Z",
            fyugoId: "1s2d",
          }),
          { status: 201, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url === "/api/fyugos/1s2d/plays/complete") {
        completeCalls += 1;
        return new Response("Should not be called", { status: 500 });
      }
      if (url === "/api/fyugos/1s2d/stats") {
        return new Response(JSON.stringify({ ok: true, fyugoId: "1s2d", stats: null }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url === "/api/fyugos/1s2d/history?limit=7") {
        listFetchCount += 1;
        const body: FyudeeHistoryApiResponse = {
          ok: true,
          fyugoId: "1s2d",
          items: summaryItems.slice(0, 7),
          nextCursor: summaryItems[6]!.historyId,
          hasMore: true,
        };
        return new Response(JSON.stringify(body), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.startsWith("/api/fyugos/1s2d/history?limit=7&cursor=")) {
        const body: FyudeeHistoryApiResponse = {
          ok: true,
          fyugoId: "1s2d",
          items: summaryItems.slice(7),
          nextCursor: null,
          hasMore: false,
        };
        return new Response(JSON.stringify(body), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url === `/api/fyugos/1s2d/history/${encodeURIComponent(godFullRecord.historyId!)}`) {
        godDetailFetchCount += 1;
        if (godDetailFetchCount === 1) {
          // Hold the first request open so we can verify duplicate-click dedupe AND stale race protection!
          return new Promise<Response>((resolve) => {
            resolveSlowGodFetch = resolve;
          });
        }
        return new Response(
          JSON.stringify({
            ok: true,
            fyugoId: "1s2d",
            historyId: godFullRecord.historyId!,
            item: godFullRecord,
          } satisfies FyudeeHistoryDetailApiResponse),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url === `/api/fyugos/1s2d/history/${encodeURIComponent(revealedFullRecord.historyId!)}`) {
        if (failFirstRevealedFetch) {
          failFirstRevealedFetch = false;
          return new Response(
            JSON.stringify({
              ok: false,
              error: "service_unavailable",
              message: "Detail fetch failed temporarily.",
            }),
            { status: 503, headers: { "Content-Type": "application/json" } },
          );
        }
        return new Response(
          JSON.stringify({
            ok: true,
            fyugoId: "1s2d",
            historyId: revealedFullRecord.historyId!,
            item: revealedFullRecord,
          } satisfies FyudeeHistoryDetailApiResponse),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }

      return new Response("Not Found", { status: 404 });
    });

    globalThis.fetch = fetchMock;

    render(
      <PlayerAuthProvider>
        <OneS2dConsole />
      </PlayerAuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getAllByRole("textbox")).toHaveLength(4);
    });

    // Make an active Easy guess so we can prove active game state stays untouched
    enter1s2dSequence("4631");
    expect(screen.getByLabelText("Guess 4631")).toBeInTheDocument();

    // Open Stats -> View History
    fireEvent.click(screen.getByRole("button", { name: "Statistics" }));
    fireEvent.click(await screen.findByRole("button", { name: "View History" }));

    const historyList = await screen.findByRole("list", { name: "1s2d FyudeeGo History" });
    expect(within(historyList).getAllByRole("listitem")).toHaveLength(7);

    // Stage 1 compact verification: summary fields present, NO guess chips or secret code!
    expect(within(historyList).getByText("God Mode")).toBeInTheDocument();
    expect(within(historyList).getByText("Cracked on attempt #3")).toBeInTheDocument();
    expect(within(historyList).getByText("3 attempts")).toBeInTheDocument();
    expect(within(historyList).getByText("01:05")).toBeInTheDocument();
    expect(historyList.textContent).not.toContain("HIJKLMN");
    expect(historyList.textContent).not.toContain("ABCDEFG");
    expect(historyList.textContent).not.toContain("0S0D");

    // Load page 2 -> 9 items total
    fireEvent.click(screen.getByRole("button", { name: "Load More" }));
    await waitFor(() => {
      expect(within(historyList).getAllByRole("listitem")).toHaveLength(9);
    });
    expect(listFetchCount).toBe(1);

    // Rapid double-click on God Mode item in one tick -> shows loading state and triggers ONLY 1 fetch!
    const historyButtons = within(historyList).getAllByRole("button");
    await act(async () => {
      historyButtons[0]!.click();
      historyButtons[0]!.click();
    });
    expect(screen.getByTestId("fyugo-history-detail-loading")).toBeInTheDocument();
    expect(godDetailFetchCount).toBe(1);

    // Before God Mode resolves, user clicks Back to History (restoring list) and picks item #2 (Revealed record)
    fireEvent.click(screen.getByRole("button", { name: "Back to History" }));
    const listDuringRace = await screen.findByRole("list", { name: "1s2d FyudeeGo History" });
    fireEvent.click(within(listDuringRace).getAllByRole("button")[1]!);
    await waitFor(() => {
      expect(screen.getByTestId("fyugo-history-detail-error")).toBeInTheDocument();
    });
    expect(screen.getByText("Detail fetch failed temporarily.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => {
      expect(screen.getByTestId("ones2d-historical-view")).toBeInTheDocument();
    });
    expect(screen.getByText("Round Revealed")).toBeInTheDocument();
    expect(screen.getByLabelText("Revealed secret sequence 9876")).toBeInTheDocument();

    // Now resolve the stale God Mode promise -> MUST NOT overwrite the Revealed record currently displayed!
    await act(async () => {
      resolveSlowGodFetch(
        new Response(
          JSON.stringify({
            ok: true,
            fyugoId: "1s2d",
            historyId: godFullRecord.historyId!,
            item: godFullRecord,
          } satisfies FyudeeHistoryDetailApiResponse),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );
    });
    expect(screen.getByText("Round Revealed")).toBeInTheDocument();
    expect(screen.queryByText("Code Decoded!")).not.toBeInTheDocument();

    // Back to History restores all 9 items without re-fetching page 1!
    fireEvent.click(screen.getByRole("button", { name: "Back to History" }));
    const restoredList = await screen.findByRole("list", { name: "1s2d FyudeeGo History" });
    expect(within(restoredList).getAllByRole("listitem")).toHaveLength(9);
    expect(listFetchCount).toBe(1);

    // Now select God Mode record -> renders complete original solved God Mode UI in read-only mode
    fireEvent.click(within(restoredList).getAllByRole("button")[0]!);
    const historicalView = await screen.findByTestId("ones2d-historical-view");
    expect(within(historicalView).getByText("Code Decoded!")).toBeInTheDocument();
    expect(within(historicalView).getByText("7S 0D")).toBeInTheDocument();
    expect(
      within(historicalView).getByLabelText("Decoded secret sequence ABCDEFG"),
    ).toBeInTheDocument();
    expect(within(historicalView).getByText("Solved in 3 attempts")).toBeInTheDocument();
    expect(within(historicalView).getAllByText("Time: 01:05").length).toBeGreaterThanOrEqual(1);

    // Unsuccessful attempts #2 and #1 rendered newest-first in DecodingTrail
    const trail = within(historicalView).getByRole("list", { name: "Decoding trail attempts" });
    const trailRows = within(trail).getAllByRole("listitem");
    expect(trailRows).toHaveLength(2);
    expect(within(trailRows[0]!).getByLabelText("Guess ABCXYZW")).toBeInTheDocument();
    expect(within(trailRows[1]!).getByLabelText("Guess HIJKLMN")).toBeInTheDocument();

    // All interactive controls disabled in historical mode
    expect(within(historicalView).getByLabelText("Difficulty")).toBeDisabled();
    expect(within(historicalView).getByRole("button", { name: "Reveal" })).toBeDisabled();
    expect(within(historicalView).getByRole("button", { name: "Restart" })).toBeDisabled();
    expect(within(historicalView).getByRole("button", { name: "Go Again" })).toBeDisabled();

    // Clicking Statistics returns to active Easy round untouched (guess 4631 still present!)
    fireEvent.click(screen.getByRole("button", { name: "Statistics" }));
    expect(screen.getByTestId("ones2d-gameplay-view")).toBeInTheDocument();
    expect((screen.getByLabelText("Difficulty") as HTMLSelectElement).value).toBe("easy");
    expect(screen.getByLabelText("Guess 4631")).toBeInTheDocument();
    expect(completeCalls).toBe(0);
  });

  it("Ultimate Tic-Tac-Toe: renders compact list, reproduces full 9x9 read-only historical board, preserves unstarted gate, and handles legacy v1.0.0 records", async () => {
    const boards: Array<Array<"X" | "O" | null>> = [
      ["X", "X", "X", "O", "O", null, null, null, null],
      ["X", "X", "X", null, "O", null, null, null, null],
      ["X", "X", "X", null, null, "O", null, null, null],
      Array(9).fill(null),
      Array(9).fill(null),
      Array(9).fill(null),
      Array(9).fill(null),
      Array(9).fill(null),
      Array(9).fill(null),
    ];

    const summaryItem: FyudeeGoHistorySummaryDto = {
      historyId: "ultimate-tic-tac-toe_yv_usr_history_tester_20261217101500",
      playId: "play-uttt-1",
      fyudeeId: AUTH_USER.yvUserId,
      fyugoId: "ultimate-tic-tac-toe",
      startedAt: "2026-12-17T10:12:00.000Z",
      completedAt: "2026-12-17T10:15:00.000Z",
      timeTaken: 180,
      result: "x-won",
      gameVersion: "1.1.0",
      createdAt: "2026-12-17T10:15:00.000Z",
      details: {
        mode: "two-fyudees",
        winner: "X",
        moveCount: 12,
        playerNames: { X: "Alice", O: "Bob" },
        microBoardsWonX: 3,
        microBoardsWonO: 0,
        microBoardsDrawn: 0,
        winningMacroLine: [0, 1, 2],
      },
    };

    const fullUtttRecord: FyudeeGoHistoryDto = {
      ...summaryItem,
      details: {
        mode: "two-fyudees",
        winner: "X",
        moveCount: 12,
        playerNames: { X: "Alice", O: "Bob" },
        microBoardsWonX: 3,
        microBoardsWonO: 0,
        microBoardsDrawn: 0,
        winningMacroLine: [0, 1, 2],
        boardCells: boards.flat(),
        lastMove: { boardIndex: 2, cellIndex: 2, player: "X" },
      },
    };

    globalThis.fetch = vi.fn<typeof fetch>(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "/api/auth/session") return authSessionResponse();
      if (url === "/api/fyugos/ultimate-tic-tac-toe/stats") {
        return new Response(
          JSON.stringify({ ok: true, fyugoId: "ultimate-tic-tac-toe", stats: null }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url === "/api/fyugos/ultimate-tic-tac-toe/history?limit=7") {
        return new Response(
          JSON.stringify({
            ok: true,
            fyugoId: "ultimate-tic-tac-toe",
            items: [summaryItem],
            nextCursor: null,
            hasMore: false,
          } satisfies FyudeeHistoryApiResponse),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (
        url ===
        `/api/fyugos/ultimate-tic-tac-toe/history/${encodeURIComponent(summaryItem.historyId)}`
      ) {
        return new Response(
          JSON.stringify({
            ok: true,
            fyugoId: "ultimate-tic-tac-toe",
            historyId: summaryItem.historyId,
            item: fullUtttRecord,
          } satisfies FyudeeHistoryDetailApiResponse),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response("Not Found", { status: 404 });
    });

    render(
      <PlayerAuthProvider>
        <UltimateTicTacToeConsole />
      </PlayerAuthProvider>,
    );

    // Wait for mode selection gate
    expect(await screen.findByRole("button", { name: "Go" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Statistics" }));
    fireEvent.click(await screen.findByRole("button", { name: "View History" }));

    const list = await screen.findByRole("list", { name: "Ultimate Tic-Tac-Toe FyudeeGo History" });
    expect(within(list).getByText("Fyudee X Won")).toBeInTheDocument();
    expect(within(list).getByText("Alice (X) vs Bob (O)")).toBeInTheDocument();
    expect(within(list).getByText("12 moves")).toBeInTheDocument();
    expect(within(list).queryByRole("region", { name: /macro board/i })).not.toBeInTheDocument();

    // Open historical match detail
    fireEvent.click(within(list).getByRole("button"));
    const historicalView = await screen.findByTestId("uttt-historical-view");

    expect(within(historicalView).getByText("Match Won!")).toBeInTheDocument();
    expect(within(historicalView).getByText("Winner: Alice")).toBeInTheDocument();
    expect(within(historicalView).getByText("12 moves")).toBeInTheDocument();
    expect(within(historicalView).getByText("Time: 03:00")).toBeInTheDocument();

    // Board cells reproduced accurately & disabled
    const cell00 = historicalView.querySelector<HTMLButtonElement>(
      'button[data-board="0"][data-cell="0"]',
    )!;
    const cell22 = historicalView.querySelector<HTMLButtonElement>(
      'button[data-board="2"][data-cell="2"]',
    )!;
    expect(cell00).toHaveAttribute("aria-label", expect.stringContaining(": X"));
    expect(cell22).toHaveAttribute("data-last-move", "true");
    expect(cell00).toBeDisabled();
    expect(within(historicalView).getByLabelText("Playing mode")).toBeDisabled();
    expect(within(historicalView).getByRole("button", { name: "Restart" })).toBeDisabled();
    expect(within(historicalView).getByRole("button", { name: "New Match" })).toBeDisabled();

    // Returning to Game preserves initial mode-selection gate untouched
    fireEvent.click(screen.getByRole("button", { name: "Statistics" }));
    expect(screen.getByRole("button", { name: "Go" })).toBeInTheDocument();

    // Verify legacy v1.0.0 adapter (no boardCells) safely reconstructs macro outcomes
    const legacyAdapted = adaptUltimateHistoryRecord({
      ...(summaryItem as FyudeeGoHistoryDto),
      gameVersion: "1.0.0",
    });
    expect(legacyAdapted.hasCellLevelBoard).toBe(false);
    expect(legacyAdapted.matchState.status).toBe("won");
    expect(legacyAdapted.matchState.winningMacroLine).toEqual([0, 1, 2]);
  });

  it("Pandhidoku: renders compact list, reproduces read-only Mastered & Revealed boards, preserves active puzzle, and supports legacy seed adaptation", async () => {
    const level49Spec = getAscendingLevelSpec(49);
    const level49Puzzle = generateAscendingPuzzle(49, "history-test-lvl49");
    const level1Spec = getAscendingLevelSpec(1);
    const level1Puzzle = generateUniquePuzzle({
      size: level1Spec.gridSize,
      seed: "active-lvl1",
      levelSpec: level1Spec,
    });

    const summaryItem: FyudeeGoHistorySummaryDto = {
      historyId: "pandhidoku_yv_usr_history_tester_20261217103000",
      playId: "play-pdk-49",
      fyudeeId: AUTH_USER.yvUserId,
      fyugoId: "pandhidoku",
      startedAt: "2026-12-17T10:25:00.000Z",
      completedAt: "2026-12-17T10:30:00.000Z",
      timeTaken: 300,
      result: "won",
      gameVersion: "1.1.0",
      createdAt: "2026-12-17T10:30:00.000Z",
      details: {
        mode: "ascending",
        size: level49Spec.gridSize,
        level: 49,
        tierLabel: level49Spec.tierLabel,
        tailMode: "pro",
        placedCount: level49Puzzle.solution.length,
      },
    };

    const fullPdkRecord: FyudeeGoHistoryDto = {
      ...summaryItem,
      details: {
        mode: "ascending",
        size: level49Spec.gridSize,
        level: 49,
        tierLabel: level49Spec.tierLabel,
        tailMode: "pro",
        puzzleSeed: level49Puzzle.seed,
        placedCount: level49Puzzle.solution.length,
        placements: [...level49Puzzle.solution],
        regionCells: level49Puzzle.regions.flat(),
      },
    };

    globalThis.fetch = vi.fn<typeof fetch>(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "/api/auth/session") return authSessionResponse();
      if (url === "/api/fyugos/pandhidoku/plays/start") {
        return new Response(
          JSON.stringify({
            ok: true,
            playId: "pdk-live-1",
            playToken: "tok-pdk",
            startedAt: "2026-12-17T11:00:00.000Z",
            fyugoId: "pandhidoku",
          }),
          { status: 201, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url === "/api/fyugos/pandhidoku/stats") {
        return new Response(JSON.stringify({ ok: true, fyugoId: "pandhidoku", stats: null }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url === "/api/fyugos/pandhidoku/history?limit=7") {
        return new Response(
          JSON.stringify({
            ok: true,
            fyugoId: "pandhidoku",
            items: [summaryItem],
            nextCursor: null,
            hasMore: false,
          } satisfies FyudeeHistoryApiResponse),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url === `/api/fyugos/pandhidoku/history/${encodeURIComponent(summaryItem.historyId)}`) {
        return new Response(
          JSON.stringify({
            ok: true,
            fyugoId: "pandhidoku",
            historyId: summaryItem.historyId,
            item: fullPdkRecord,
          } satisfies FyudeeHistoryDetailApiResponse),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response("Not Found", { status: 404 });
    });

    render(
      <PlayerAuthProvider>
        <PandhidokuConsole
          generators={{
            generateAscending: () => level1Puzzle,
            generateRandom: () => level1Puzzle,
          }}
        />
      </PlayerAuthProvider>,
    );

    // Start Level 1 and place 1 pig so we verify active state preservation
    fireEvent.click(screen.getByRole("radio", { name: /Levels/i }));
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    const firstCell = document.querySelector<HTMLButtonElement>(
      'button[data-row="0"][data-col="0"]',
    )!;
    await act(async () => {
      fireEvent.keyDown(firstCell, { key: "Enter" });
    });
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("1/5");

    // Open Stats -> View History
    fireEvent.click(screen.getByRole("button", { name: "Statistics" }));
    fireEvent.click(await screen.findByRole("button", { name: "View History" }));

    const list = await screen.findByRole("list", { name: "Pandhidoku FyudeeGo History" });
    expect(within(list).getByText("Level 49 / 49")).toBeInTheDocument();
    expect(within(list).getByText("11×11")).toBeInTheDocument();
    expect(within(list).getByText("11 pigs placed")).toBeInTheDocument();
    // Placement coordinates must NOT be shown in compact list
    expect(list.textContent).not.toMatch(/r\d+c\d+/);

    // Click history item -> renders read-only Level 49 Pandhidoku Master! board
    fireEvent.click(within(list).getByRole("button"));
    const historicalView = await screen.findByTestId("pandhidoku-historical-view");

    expect(within(historicalView).getByText("Pandhidoku Master!")).toBeInTheDocument();
    expect(within(historicalView).getByText("49 / 49 Levels Completed")).toBeInTheDocument();
    expect(within(historicalView).getByTestId("pandhidoku-pig-count")).toHaveTextContent("11/11");
    expect(within(historicalView).getByTestId("pandhidoku-timer")).toHaveTextContent("05:00");
    expect(within(historicalView).getByRole("button", { name: "Modes" })).toBeDisabled();
    expect(within(historicalView).getByRole("button", { name: "Restart" })).toBeDisabled();
    expect(within(historicalView).getByRole("button", { name: "Reveal" })).toBeDisabled();
    expect(within(historicalView).getByRole("button", { name: "Start Fresh Run" })).toBeDisabled();

    const firstSolutionCell = level49Puzzle.solution[0]!;
    const pigCell = historicalView.querySelector<HTMLButtonElement>(
      `button[data-row="${firstSolutionCell.row}"][data-col="${firstSolutionCell.col}"]`,
    )!;
    expect(pigCell).toHaveAttribute("data-has-pig", "true");
    expect(pigCell).toBeDisabled();

    // Return to active Level 1 game -> 1/5 pigs preserved untouched!
    fireEvent.click(screen.getByRole("button", { name: "Statistics" }));
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("1/5");

    // Verify legacy v1.0.0 Pandhidoku adapter (without regionCells) regenerates exact regions from puzzleSeed
    const legacyPdkAdapted = adaptPandhidokuHistoryRecord({
      ...fullPdkRecord,
      gameVersion: "1.0.0",
      details: {
        mode: "ascending",
        size: level49Spec.gridSize,
        level: 49,
        tierLabel: level49Spec.tierLabel,
        tailMode: "pro",
        puzzleSeed: level49Puzzle.seed,
        placedCount: level49Puzzle.solution.length,
        placements: [...level49Puzzle.solution],
      },
    });
    expect(legacyPdkAdapted.hasExactRegions).toBe(true);
    expect(legacyPdkAdapted.regions).toEqual(level49Puzzle.regions);
  });
});
