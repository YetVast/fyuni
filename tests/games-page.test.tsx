import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ExploreFyugosPage from "@/app/fyugos/page";
import LegacyGamesRedirectPage from "@/app/games/page";
import { FyugoExplorer } from "@/components/games/FyugoExplorer";
import { getAllFyugos } from "@/data/fyugos";
import { getExistingIzuzuSession } from "@/lib/guest-session";

describe("FYUni Explore Fyugos page (/fyugos) and legacy redirect", () => {
  it("renders Explore Fyugos without Categories section or Featured Only toggle", () => {
    const { container } = render(<ExploreFyugosPage />);

    expect(screen.getByRole("heading", { level: 1, name: "Explore Fyugos" })).toBeInTheDocument();
    expect(screen.getByText("9 / 9")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2, name: "Categories" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Featured Only/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Instant Guest Access/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Go as izuzu/i })).not.toBeInTheDocument();
    expect(container.textContent).not.toMatch(/\bFYU-\d+\b/);
    expect(container.textContent).not.toMatch(/Guest Play/i);
    expect(screen.getByAltText(/code-breaking slot machine/i)).toHaveAttribute(
      "src",
      "/images/fyugos/1s2d.jpg",
    );
    expect(container.textContent).not.toMatch(/FYUniverse/i);
    expect(container.textContent).not.toMatch(/\b(game|games)\b/i);

    // Embedded playable Fyugos show Go izuzu action and establish izuzu session on click
    const goIzuzu1s2d = screen.getByRole("link", { name: "Go izuzu: 1s2d — Decode the Code" });
    expect(goIzuzu1s2d).toHaveAttribute("href", "/fyugos/1s2d");
    expect(goIzuzu1s2d).toHaveTextContent("Go izuzu");
    fireEvent.click(goIzuzu1s2d);
    expect(getExistingIzuzuSession()?.displayName).toBe("izuzu");

    const goLocButton = screen.getByRole("button", { name: /GoLoc/i });
    fireEvent.click(goLocButton);

    expect(screen.getByText("3 / 9")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "1s2d — Decode the Code" })).toHaveAttribute(
      "href",
      "/fyugos/1s2d",
    );
    expect(
      screen.getByRole("link", {
        name: "Ultimate Tic-Tac-Toe — The Ultimate Strategy Challenge",
      }),
    ).toHaveAttribute("href", "/fyugos/ultimate-tic-tac-toe");
    expect(
      screen.getByRole("link", {
        name: "Pandhidoku — The Pig Logic Puzzle",
      }),
    ).toHaveAttribute("href", "/fyugos/pandhidoku");
    expect(
      screen.getByRole("link", {
        name: /Go Fyugo: Pandhidoku/i,
      }),
    ).toHaveAttribute("href", "/fyugos/pandhidoku");
  });

  it("displays a clear GoLoc empty state when no embedded playable Fyugos exist", () => {
    const showcaseOnly = getAllFyugos().filter((item) => item.status === "coming-soon");
    render(<FyugoExplorer fyugos={showcaseOnly} />);

    fireEvent.click(screen.getByRole("button", { name: /GoLoc/i }));

    expect(
      screen.getByText("No embedded playable Fyugos are currently available in GoLoc."),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Reset Filters/i }));
    expect(screen.getByText("6 / 6")).toBeInTheDocument();
  });

  it("redirects legacy /games route to /fyugos", () => {
    expect(() => LegacyGamesRedirectPage()).toThrow("NEXT_REDIRECT:/fyugos");
  });
});
