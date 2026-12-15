import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "@/app/page";

describe("FYUni Homepage", () => {
  it("renders Fyugo terminology, izuzu guest entry, 1s2d, and no FYUniverse or Categories", () => {
    const { container } = render(<HomePage />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /Enter the World of Fyugos\./i,
      }),
    ).toBeInTheDocument();

    expect(screen.getByRole("link", { name: /^Explore Fyugos$/i })).toHaveAttribute(
      "href",
      "/games",
    );
    expect(screen.getByRole("button", { name: /Go as izuzu/i })).toBeInTheDocument();
    expect(screen.getByText("No login need, just go and have fun")).toBeInTheDocument();

    expect(screen.getByRole("heading", { level: 2, name: "Explore Fyugos" })).toBeInTheDocument();

    for (const title of [
      "1s2d — Decode the Code",
      "Number Nexus",
      "Memory Matrix",
      "Word Forge",
      "Quantum Match",
      "Pixel Quest",
      "Brain Circuit",
    ]) {
      expect(screen.getAllByText(title).length).toBeGreaterThan(0);
    }

    const goFyugoLinks = screen.getAllByRole("link", { name: /^Go Fyugo$/i });
    expect(goFyugoLinks.length).toBeGreaterThanOrEqual(7);
    expect(goFyugoLinks[0]).toHaveAttribute("href", "/fyugos/1s2d");

    expect(screen.queryByRole("button", { name: /Featured Only/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Word Game/i })).not.toBeInTheDocument();
    expect(container.textContent).not.toMatch(/FYUniverse/i);
    expect(container.textContent).not.toMatch(/\b(game|games)\b/i);
  });

  it("filters to embedded playable Fyugos with GoLoc and supports search reset", () => {
    render(<HomePage />);

    expect(screen.getByText("7 / 7")).toBeInTheDocument();

    const goLocButton = screen.getByRole("button", { name: /GoLoc/i });
    fireEvent.click(goLocButton);

    expect(goLocButton).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("1 / 7")).toBeInTheDocument();

    const searchInput = screen.getByRole("searchbox", { name: "Search Fyugos" });
    fireEvent.change(searchInput, { target: { value: "nonexistent" } });

    expect(
      screen.getByText(/No Fyugos match your current discovery filters\./i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Reset Filters/i }));
    expect(screen.getByText("7 / 7")).toBeInTheDocument();
  });
});
