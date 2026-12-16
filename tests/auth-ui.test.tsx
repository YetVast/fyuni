import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthErrorBanner } from "@/components/auth/AuthErrorBanner";
import { PlayerAuthProvider } from "@/components/auth/PlayerAuthProvider";
import { OneS2dConsole } from "@/components/fyugos/1s2d/OneS2dConsole";
import { FyugoExplorer } from "@/components/games/FyugoExplorer";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getAllFyugos } from "@/data/fyugos";
import { getExistingIzuzuSession } from "@/lib/guest-session";

describe("FYUni optional Yet Vast Auth UI and izuzu guest isolation", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    window.history.replaceState(null, "", "/");
    vi.restoreAllMocks();
  });

  it("shows loading state then transitions to guest mode with Go as izuzu and Sign in without triggering OAuth", async () => {
    let resolveFetch: ((value: Response) => void) | undefined;
    const fetchMock = vi.fn<typeof fetch>(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );
    globalThis.fetch = fetchMock;

    render(
      <PlayerAuthProvider>
        <SiteHeader />
      </PlayerAuthProvider>,
    );

    expect(
      screen.getByRole("status", { name: "Checking authentication status" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Go as izuzu/i })).toBeInTheDocument();

    resolveFetch?.(
      new Response(JSON.stringify({ authenticated: false, playerType: "guest", user: null }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Sign in/i })).toBeInTheDocument();
    });

    // Clicking Go as izuzu establishes guest session locally without calling /api/auth/authorize
    fireEvent.click(screen.getByRole("button", { name: /Go as izuzu/i }));
    expect(screen.getByText("No login needed, just go and have fun.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Enter as izuzu" }));

    const izuzu = getExistingIzuzuSession();
    expect(izuzu?.displayName).toBe("izuzu");
    expect(izuzu?.persistenceScope).toBe("session-only");
    expect("yvUserId" in (izuzu ?? {})).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/auth/session", expect.any(Object));
  });

  it("displays authenticated Fyudee identity, account navigation, and signs out cleanly back to guest mode", async () => {
    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "/api/auth/session") {
        return new Response(
          JSON.stringify({
            authenticated: true,
            playerType: "fyudee",
            user: {
              yvUserId: "yv_usr_ada_01",
              displayName: "Ada Lovelace",
              email: "ada@example.com",
              provider: "google",
              expiresAt: "2030-01-01T00:00:00.000Z",
            },
            csrfToken: "csrf-test-token",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url === "/api/auth/logout") {
        return new Response(JSON.stringify({ ok: true, playerType: "guest" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response("Not Found", { status: 404 });
    });
    globalThis.fetch = fetchMock;

    render(
      <PlayerAuthProvider>
        <SiteHeader />
      </PlayerAuthProvider>,
    );

    const accountBtn = await screen.findByRole("button", {
      name: /Fyudee account: Ada Lovelace/i,
    });
    expect(accountBtn).toBeInTheDocument();

    fireEvent.click(accountBtn);
    expect(screen.getByText("yv_usr_ada_01")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Yet Vast Account/i })).toHaveAttribute(
      "href",
      "https://auth.yetvast.com/account",
    );

    fireEvent.click(screen.getByRole("button", { name: /Sign out/i }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Sign in/i })).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: /Go as izuzu/i })).toBeInTheDocument();
  });

  it("keeps Fyugo discovery and 1s2d gameplay working when authentication service is unavailable or errors", async () => {
    window.history.replaceState(null, "", "/?auth_error=auth_unavailable");
    globalThis.fetch = vi.fn<typeof fetch>(async () => {
      throw new Error("Network failure");
    });

    render(
      <PlayerAuthProvider>
        <SiteHeader />
        <AuthErrorBanner />
        <FyugoExplorer fyugos={getAllFyugos()} />
        <OneS2dConsole />
      </PlayerAuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });
    expect(screen.getByText(/Yet Vast Auth is temporarily unavailable/i)).toBeInTheDocument();
    expect(screen.getByText("9 / 9")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "1s2d" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Dismiss authentication notice" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
