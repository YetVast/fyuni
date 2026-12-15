import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import GamesPage from "@/app/games/page";

describe("FYUni Explore Games page", () => {
  it("applies validated URL category query filtering and renders all six categories", async () => {
    const view = await GamesPage({
      searchParams: Promise.resolve({ category: "strategy" }),
    });
    render(view);

    expect(screen.getByRole("heading", { level: 1, name: "Explore Games" })).toBeInTheDocument();
    expect(screen.getByText("1 / 6")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Quantum Match" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Categories" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Filter Puzzle/i })).toHaveAttribute(
      "href",
      "/games?category=puzzle",
    );
  });

  it("falls back to all Fyugos when category query parameter is untrusted", async () => {
    const view = await GamesPage({
      searchParams: Promise.resolve({ category: "not-a-category" }),
    });
    render(view);

    expect(screen.getByText("6 / 6")).toBeInTheDocument();
  });
});
