import { fireEvent, render, screen } from "@testing-library/react";
import Link from "next/link";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FyugoExitGuardProvider, useFyugoExitGuard } from "@/components/fyugos/FyugoExitGuard";
import { SiteHeader } from "@/components/layout/SiteHeader";

const guardMocks = vi.hoisted(() => ({
  push: vi.fn(),
  back: vi.fn(),
  pathname: "/fyugos/pandhidoku",
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: guardMocks.push,
    replace: vi.fn(),
    back: guardMocks.back,
    prefetch: vi.fn(),
  }),
  usePathname: () => guardMocks.pathname,
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));

function GuardHarness({ active }: { active: boolean }) {
  useFyugoExitGuard(active);
  return (
    <div>
      <SiteHeader />
      <Link href="/fyugos/pandhidoku">Stay on current Fyugo</Link>
      <button type="button">In-Fyugo Action</button>
    </div>
  );
}

afterEach(() => {
  guardMocks.push.mockReset();
  guardMocks.back.mockReset();
  guardMocks.pathname = "/fyugos/pandhidoku";
  vi.restoreAllMocks();
});

describe("Shared FyugoExitGuard navigation confirmation", () => {
  it("prompts on platform exit links when active, keeps page on Stay, and navigates on Exit Fyugo", () => {
    const firstRender = render(
      <FyugoExitGuardProvider>
        <GuardHarness active />
      </FyugoExitGuardProvider>,
    );

    // Clicking Explore Fyugos opens confirmation without navigating yet
    fireEvent.click(screen.getByRole("link", { name: "Explore Fyugos" }));
    expect(screen.getByRole("heading", { name: "Leave this Fyugo?" })).toBeInTheDocument();
    expect(screen.getByText("Your current progress may be lost if you leave.")).toBeInTheDocument();
    expect(guardMocks.push).not.toHaveBeenCalled();

    // Stay closes dialog and keeps player on page
    fireEvent.click(screen.getByRole("button", { name: "Stay" }));
    expect(screen.queryByRole("heading", { name: "Leave this Fyugo?" })).not.toBeInTheDocument();
    expect(guardMocks.push).not.toHaveBeenCalled();

    // Same-page link or non-navigation button never triggers confirmation
    fireEvent.click(screen.getByRole("link", { name: "Stay on current Fyugo" }));
    fireEvent.click(screen.getByRole("button", { name: "In-Fyugo Action" }));
    expect(screen.queryByRole("heading", { name: "Leave this Fyugo?" })).not.toBeInTheDocument();

    // Clicking About confirms and Exit Fyugo proceeds to /about
    fireEvent.click(screen.getByRole("link", { name: "About" }));
    expect(screen.getByRole("heading", { name: "Leave this Fyugo?" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Exit Fyugo" }));
    expect(guardMocks.push).toHaveBeenCalledWith("/about");

    firstRender.unmount();

    // Fresh active session confirms Home / FYUni logo exits cleanly
    render(
      <FyugoExitGuardProvider>
        <GuardHarness active />
      </FyugoExitGuardProvider>,
    );
    fireEvent.click(screen.getByRole("link", { name: "Home" }));
    expect(screen.getByRole("heading", { name: "Leave this Fyugo?" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Exit Fyugo" }));
    expect(guardMocks.push).toHaveBeenCalledWith("/");
  });

  it("does not prompt when gameplay guard is inactive and handles browser back without trapping", () => {
    const historyGoSpy = vi.spyOn(window.history, "go").mockImplementation(() => {});

    const { rerender } = render(
      <FyugoExitGuardProvider>
        <GuardHarness active={false} />
      </FyugoExitGuardProvider>,
    );

    fireEvent.click(screen.getByRole("link", { name: "Explore Fyugos" }));
    expect(screen.queryByRole("heading", { name: "Leave this Fyugo?" })).not.toBeInTheDocument();

    rerender(
      <FyugoExitGuardProvider>
        <GuardHarness active />
      </FyugoExitGuardProvider>,
    );

    // Browser back opens confirmation, Stay cancels without trapping, Exit Fyugo navigates back past sentinel
    fireEvent(window, new PopStateEvent("popstate"));
    expect(screen.getByRole("heading", { name: "Leave this Fyugo?" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Stay" }));
    expect(historyGoSpy).not.toHaveBeenCalled();

    fireEvent(window, new PopStateEvent("popstate"));
    expect(screen.getByRole("heading", { name: "Leave this Fyugo?" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Exit Fyugo" }));
    expect(historyGoSpy).toHaveBeenCalledWith(-2);
  });
});
