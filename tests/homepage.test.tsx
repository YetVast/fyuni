import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "@/app/page";

describe("FYUni Homepage", () => {
  it("renders hero identity, all six showcase Fyugos, and FYUniverse relationship copy", () => {
    render(<HomePage />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /Enter the World of Games\./i,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        /Discover games, challenge your mind and explore new digital experiences on FYUni\./i,
      ),
    ).toBeInTheDocument();

    expect(screen.getByRole("link", { name: /Explore Games/i })).toHaveAttribute("href", "/games");
    expect(screen.getByRole("link", { name: /Discover FYUni/i })).toHaveAttribute(
      "href",
      "/#about",
    );

    for (const title of [
      "Number Nexus",
      "Memory Matrix",
      "Word Forge",
      "Quantum Match",
      "Pixel Quest",
      "Brain Circuit",
    ]) {
      expect(screen.getAllByText(title).length).toBeGreaterThan(0);
    }

    expect(screen.getAllByText("Coming Soon").length).toBeGreaterThanOrEqual(6);
    expect(screen.getByRole("heading", { level: 2, name: "About FYUni" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: /FYUni inside the FYUniverse Ecosystem/i }),
    ).toBeInTheDocument();
  });

  it("supports interactive category filtering, empty state, and filter reset", () => {
    render(<HomePage />);

    const wordGameButton = screen.getByRole("button", { name: /Word Game/i });
    fireEvent.click(wordGameButton);

    expect(wordGameButton).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("1 / 6")).toBeInTheDocument();

    const featuredOnlyButton = screen.getByRole("button", { name: /Featured Only/i });
    fireEvent.click(featuredOnlyButton);

    expect(
      screen.getByText(/No Fyugos match Word Game with Featured Only enabled\./i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Reset Filters/i }));
    expect(screen.getByText("6 / 6")).toBeInTheDocument();
  });
});
