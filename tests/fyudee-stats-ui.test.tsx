import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthErrorBanner } from "@/components/auth/AuthErrorBanner";
import { PlayerAuthProvider } from "@/components/auth/PlayerAuthProvider";
import { OneS2dConsole } from "@/components/fyugos/1s2d/OneS2dConsole";
import { PandhidokuConsole } from "@/components/fyugos/pandhidoku/PandhidokuConsole";
import { UltimateTicTacToeConsole } from "@/components/fyugos/ultimate-tic-tac-toe/UltimateTicTacToeConsole";
import { FyugoExplorer } from "@/components/games/FyugoExplorer";
import { MobileNav } from "@/components/layout/MobileNav";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getAllFyugos } from "@/data/fyugos";
import * as oneS2dEngine from "@/lib/fyugos/1s2d/engine";
import { getAscendingLevelSpec } from "@/lib/fyugos/pandhidoku/config";
import { generateUniquePuzzle } from "@/lib/fyugos/pandhidoku/generator";
import type { FyudeeIdentity } from "@/types/auth";
import type {
  FyudeeGoHistoryDto,
  FyudeeGoHistorySummaryDto,
  FyudeeGoStatsDto,
  FyudeeHistoryApiResponse,
} from "@/types/fyudee-stats";

const AUTH_USER: FyudeeIdentity = {
  yvUserId: "yv_usr_ada_01",
  displayName: "Ada Lovelace",
  email: "ada@example.com",
  provider: "google",
  expiresAt: "2030-01-01T00:00:00.000Z",
};

function make1s2dHistorySummaryItem(index: number): FyudeeGoHistorySummaryDto {
  const iso = new Date(Date.UTC(2026, 11, 17, 12, 0, index)).toISOString();
  return {
    historyId: `1s2d_yv_usr_ada_01_2026121712000${index}`,
    playId: `play-${index}`,
    fyudeeId: AUTH_USER.yvUserId,
    fyugoId: "1s2d",
    startedAt: iso,
    completedAt: iso,
    timeTaken: 20 + index,
    result: "won",
    gameVersion: "1.0.0",
    createdAt: iso,
    details: {
      difficultyId: "easy",
      difficultyName: "Easy",
      codeLength: 4,
      attemptCount: 2,
      crackedAttemptNumber: 2,
    },
  };
}

function make1s2dHistoryItem(index: number): FyudeeGoHistoryDto {
  const iso = new Date(Date.UTC(2026, 11, 17, 12, 0, index)).toISOString();
  return {
    historyId: `1s2d_yv_usr_ada_01_2026121712000${index}`,
    playId: `play-${index}`,
    fyudeeId: AUTH_USER.yvUserId,
    fyugoId: "1s2d",
    startedAt: iso,
    completedAt: iso,
    timeTaken: 20 + index,
    result: "won",
    gameVersion: "1.0.0",
    createdAt: iso,
    details: {
      difficultyId: "easy",
      difficultyName: "Easy",
      codeLength: 4,
      attemptCount: 2,
      crackedAttemptNumber: 2,
      revealedSecret: "5234",
      attempts: [
        { attemptNumber: 1, guess: "1678", spotOn: 0, displaced: 0, result: "0S0D" },
        { attemptNumber: 2, guess: "5234", spotOn: 4, displaced: 0, result: "4S0D" },
      ],
    },
  };
}

function enter1s2dSequence(sequence: string) {
  const boxes = screen.getAllByRole("textbox");
  for (let i = 0; i < sequence.length; i += 1) {
    fireEvent.change(boxes[i]!, { target: { value: sequence[i]! } });
  }
}

describe("FYUni Stats & History UI, guest gate, pagination & izuzu hiding", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    window.history.replaceState(null, "", "/");
    vi.restoreAllMocks();
  });

  it("shows sign-in requirement for izuzu guests on Stats without resetting active gameplay", async () => {
    vi.spyOn(oneS2dEngine, "generateSecretCode").mockReturnValue("5234");
    globalThis.fetch = vi.fn<typeof fetch>(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "/api/auth/session") {
        return new Response(
          JSON.stringify({ authenticated: false, playerType: "guest", user: null }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response("Unexpected call", { status: 500 });
    });

    render(
      <PlayerAuthProvider>
        <OneS2dConsole />
      </PlayerAuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getAllByRole("textbox")).toHaveLength(4);
    });

    // Play 1 unsuccessful guess so active round state exists
    enter1s2dSequence("4631");
    expect(screen.getByLabelText("Guess 4631")).toBeInTheDocument();

    // Info on left, title centered, Stats on right
    const infoBtn = screen.getByRole("button", { name: "Instructions" });
    const statsBtn = screen.getByRole("button", { name: "Statistics" });
    expect(infoBtn).toHaveClass("justify-self-start");
    expect(statsBtn).toHaveClass("justify-self-end");

    // Open Stats -> replaces gameplay area and shows Sign-in requirement
    fireEvent.click(statsBtn);
    expect(screen.queryByTestId("ones2d-gameplay-view")).not.toBeInTheDocument();
    expect(screen.getByTestId("stats-signin-required")).toBeInTheDocument();
    expect(screen.getByText(/Sign in required for Stats/i)).toBeInTheDocument();

    // Info button remains functional inside Stats view
    fireEvent.click(infoBtn);
    expect(screen.getByText("How to Play")).toBeInTheDocument();
    fireEvent.click(infoBtn);

    // Returning to game preserves prior unsuccessful attempt
    fireEvent.click(screen.getAllByRole("button", { name: "Back to Game" })[0]!);
    expect(screen.getByTestId("ones2d-gameplay-view")).toBeInTheDocument();
    expect(screen.getByLabelText("Guess 4631")).toBeInTheDocument();
  });

  it("loads personal Stats, lazy-loads History below Stats, paginates 7-per-page with Retry, and records completions for authenticated Fyudee", async () => {
    vi.spyOn(oneS2dEngine, "generateSecretCode").mockReturnValue("5234");

    const sampleStats: FyudeeGoStatsDto = {
      fyudeeId: AUTH_USER.yvUserId,
      fyugoId: "1s2d",
      totalPlays: 9,
      completedPlays: 8,
      wins: 8,
      losses: 1,
      totalTimeTaken: 240,
      averageTimeTaken: 26.7,
      updatedAt: "2026-12-17T12:00:00.000Z",
      gameStats: {
        highestDifficulty: "hard",
        bestCrackedAttemptNumber: 2,
        averageCrackedAttemptNumber: 3.5,
        fastestSolveSeconds: 18,
        winsByDifficulty: { easy: 5, medium: 2, hard: 1 },
      },
    };

    const page1Items = Array.from({ length: 7 }, (_, i) => make1s2dHistorySummaryItem(10 - i));
    const page2Items = Array.from({ length: 2 }, (_, i) => make1s2dHistorySummaryItem(3 - i));

    let historyPage2Calls = 0;
    let completeCalls = 0;

    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      const url = typeof input === "string" ? input : input.toString();

      if (url === "/api/auth/session") {
        return new Response(
          JSON.stringify({
            authenticated: true,
            playerType: "fyudee",
            user: AUTH_USER,
            csrfToken: "csrf-test",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }

      if (url === "/api/fyugos/1s2d/plays/start") {
        return new Response(
          JSON.stringify({
            ok: true,
            playId: "live-play-1",
            playToken: "signed-token-1",
            startedAt: "2026-12-17T12:05:00.000Z",
            fyugoId: "1s2d",
          }),
          { status: 201, headers: { "Content-Type": "application/json" } },
        );
      }

      if (url === "/api/fyugos/1s2d/plays/complete") {
        completeCalls += 1;
        return new Response(
          JSON.stringify({
            ok: true,
            duplicate: false,
            play: make1s2dHistoryItem(99),
            stats: { ...sampleStats, totalPlays: 10, completedPlays: 9, wins: 9 },
          }),
          { status: 201, headers: { "Content-Type": "application/json" } },
        );
      }

      if (url === "/api/fyugos/1s2d/stats") {
        return new Response(JSON.stringify({ ok: true, fyugoId: "1s2d", stats: sampleStats }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }

      if (url === "/api/fyugos/1s2d/history?limit=7") {
        const body: FyudeeHistoryApiResponse = {
          ok: true,
          fyugoId: "1s2d",
          items: page1Items,
          nextCursor: "play-4",
          hasMore: true,
        };
        return new Response(JSON.stringify(body), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }

      if (url === "/api/fyugos/1s2d/history?limit=7&cursor=play-4") {
        historyPage2Calls += 1;
        if (historyPage2Calls === 1) {
          return new Response(
            JSON.stringify({
              ok: false,
              error: "service_unavailable",
              message: "Temporary Firestore read error",
            }),
            { status: 503, headers: { "Content-Type": "application/json" } },
          );
        }
        const body: FyudeeHistoryApiResponse = {
          ok: true,
          fyugoId: "1s2d",
          items: page2Items,
          nextCursor: null,
          hasMore: false,
        };
        return new Response(JSON.stringify(body), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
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
      expect(fetchMock).toHaveBeenCalledWith("/api/fyugos/1s2d/plays/start", expect.any(Object));
    });

    // History must NOT be fetched until user opens Stats -> View History
    expect(fetchMock).not.toHaveBeenCalledWith(
      expect.stringContaining("/api/fyugos/1s2d/history"),
      expect.any(Object),
    );

    // Click Stats button
    fireEvent.click(screen.getByRole("button", { name: "Statistics" }));

    const statsSummary = await screen.findByTestId("fyugo-stats-summary");
    expect(within(statsSummary).getByText("9")).toBeInTheDocument(); // totalPlays
    expect(within(statsSummary).getByText("#2")).toBeInTheDocument(); // bestCrackedAttemptNumber
    expect(within(statsSummary).getByText("Hard")).toBeInTheDocument(); // highestDifficulty

    // History still not fetched before clicking View History
    expect(fetchMock).not.toHaveBeenCalledWith(
      expect.stringContaining("/api/fyugos/1s2d/history"),
      expect.any(Object),
    );

    // Click View History
    fireEvent.click(screen.getByRole("button", { name: "View History" }));

    const historyList = await screen.findByRole("list", { name: "1s2d FyudeeGo History" });
    expect(screen.getByRole("heading", { name: "FyudeeGo History" })).toBeInTheDocument();
    expect(within(historyList).getAllByRole("listitem")).toHaveLength(7);

    // Stats section MUST remain visible above History
    expect(screen.getByTestId("fyugo-stats-summary")).toBeInTheDocument();
    expect(
      screen
        .getByTestId("fyugo-stats-summary")
        .compareDocumentPosition(screen.getByTestId("fyugo-history-section")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    // Load More fails first -> Retry succeeds and hides Load More when hasMore=false
    fireEvent.click(screen.getByRole("button", { name: "Load More" }));
    await waitFor(() => {
      expect(screen.getByText("Temporary Firestore read error")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => {
      expect(within(historyList).getAllByRole("listitem")).toHaveLength(9);
    });
    expect(screen.queryByRole("button", { name: "Load More" })).not.toBeInTheDocument();

    // Collapse History -> Stats remain visible
    fireEvent.click(screen.getByRole("button", { name: "Hide History" }));
    expect(screen.queryByTestId("fyugo-history-section")).not.toBeInTheDocument();
    expect(screen.getByTestId("fyugo-stats-summary")).toBeInTheDocument();

    // Return to Game and win round -> records completion once
    fireEvent.click(screen.getByRole("button", { name: "Back to Game" }));
    enter1s2dSequence("5234");

    await waitFor(() => {
      expect(completeCalls).toBe(1);
    });
    expect(screen.getByText("Saved to your Fyudee stats & history")).toBeInTheDocument();
  });

  it("never displays Go as izuzu or Go izuzu options for authenticated Fyudees across navigation, cards, or error banner", async () => {
    window.history.replaceState(null, "", "/?auth_error=sign_out_failed");
    globalThis.fetch = vi.fn<typeof fetch>(
      async () =>
        new Response(
          JSON.stringify({
            authenticated: true,
            playerType: "fyudee",
            user: AUTH_USER,
            csrfToken: "csrf-test",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
    );

    const { container } = render(
      <PlayerAuthProvider>
        <SiteHeader />
        <AuthErrorBanner />
        <MobileNav items={[{ label: "Home", href: "/" }]} />
        <FyugoExplorer fyugos={getAllFyugos()} />
      </PlayerAuthProvider>,
    );

    await screen.findByRole("button", { name: /Fyudee account: Ada Lovelace/i });

    // Open mobile drawer too (SiteHeader already mounts MobileNav)
    fireEvent.click(screen.getAllByRole("button", { name: "Open navigation menu" })[0]!);

    expect(screen.queryByRole("button", { name: /Go as izuzu/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Go izuzu/i })).not.toBeInTheDocument();
    expect(container.textContent).not.toMatch(/Go as izuzu/i);
    expect(container.textContent).not.toMatch(/Go izuzu/i);
  });

  it("preserves active Ultimate Tic-Tac-Toe and Pandhidoku gameplay state when toggling Stats", async () => {
    globalThis.fetch = vi.fn<typeof fetch>(
      async () =>
        new Response(JSON.stringify({ authenticated: false, playerType: "guest", user: null }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
    );

    const { unmount } = render(
      <PlayerAuthProvider>
        <UltimateTicTacToeConsole />
      </PlayerAuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Go" })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    const cell00 = document.querySelector<HTMLButtonElement>(
      'button[data-board="0"][data-cell="0"]',
    )!;
    fireEvent.click(cell00);
    expect(cell00).toHaveAttribute("aria-label", expect.stringContaining(": X"));

    // Toggle Stats and return -> board move preserved
    fireEvent.click(screen.getByRole("button", { name: "Statistics" }));
    expect(screen.getByTestId("fyugo-stats-panel")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Back to Game" })[0]!);
    expect(
      document.querySelector<HTMLButtonElement>('button[data-board="0"][data-cell="0"]'),
    ).toHaveAttribute("aria-label", expect.stringContaining(": X"));

    unmount();

    // Pandhidoku preservation check
    const spec = getAscendingLevelSpec(1);
    const fixedPuzzle = generateUniquePuzzle({
      size: spec.gridSize,
      seed: "stats-preserve-1",
      levelSpec: spec,
    });
    render(
      <PlayerAuthProvider>
        <PandhidokuConsole
          generators={{
            generateAscending: () => fixedPuzzle,
            generateRandom: () => fixedPuzzle,
          }}
        />
      </PlayerAuthProvider>,
    );

    fireEvent.click(screen.getByRole("radio", { name: /Levels/i }));
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    const pdkCell = document.querySelector<HTMLButtonElement>(
      'button[data-row="0"][data-col="0"]',
    )!;
    await act(async () => {
      fireEvent.keyDown(pdkCell, { key: "Enter" });
    });
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("1/5");

    fireEvent.click(screen.getByRole("button", { name: "Statistics" }));
    expect(screen.getByTestId("fyugo-stats-panel")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Back to Game" })[0]!);
    expect(screen.getByTestId("pandhidoku-pig-count")).toHaveTextContent("1/5");
  });
});
