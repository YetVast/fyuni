import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AboutPage from "@/app/about/page";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { getAllFyugos } from "@/data/fyugos";

describe("FYUni navigation, theming, footer, and about page", () => {
  it("renders streamlined navigation without Categories and shows izuzu guest indicator", () => {
    const { container } = render(<SiteHeader />);

    expect(screen.getByRole("link", { name: /FYUni/i })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Explore Fyugos" })).toHaveAttribute("href", "/fyugos");
    expect(screen.getByRole("link", { name: "About" })).toHaveAttribute("href", "/about");

    expect(screen.queryByRole("link", { name: /Categories/i })).not.toBeInTheDocument();
    expect(container.textContent).not.toMatch(/FYUniverse/i);
    expect(screen.getByText("izuzu")).toBeInTheDocument();
  });

  it("toggles light and dark theme class and persists preference", () => {
    document.documentElement.classList.remove("dark");
    window.localStorage.clear();

    render(<ThemeToggle />);
    const toggle = screen.getByRole("button", { name: /Switch to dark theme/i });
    fireEvent.click(toggle);

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(window.localStorage.getItem("yvs-theme")).toBe("dark");
    expect(screen.getByRole("button", { name: /Switch to light theme/i })).toBeInTheDocument();
  });

  it("renders footer links using GoLoc playable route for 1s2d and excludes Categories & FYUniverse", () => {
    const { container } = render(<SiteFooter fyugos={getAllFyugos()} />);

    expect(screen.getByText(/Yet Vast Solutions\. All rights reserved\./i)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "1s2d — Decode the Code" })[0]).toHaveAttribute(
      "href",
      "/fyugos/1s2d",
    );
    expect(screen.getByRole("link", { name: "Number Nexus" })).toHaveAttribute(
      "href",
      "/fyugos/number-nexus",
    );
    expect(screen.getByRole("link", { name: "About FYUni" })).toHaveAttribute("href", "/about");
    expect(screen.queryByRole("link", { name: /Categories/i })).not.toBeInTheDocument();
    expect(container.textContent).not.toMatch(/FYUniverse/i);
    expect(screen.queryByRole("link", { name: /@/i })).not.toBeInTheDocument();
  });

  it("renders About page terminology and V0/V0.1 vs planned roadmap without FYUniverse", () => {
    const { container } = render(<AboutPage />);

    expect(screen.getByRole("heading", { level: 1, name: "About FYUni" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Platform Terminology" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Platform Roadmap" })).toBeInTheDocument();
    expect(screen.getByText("GoLoc")).toBeInTheDocument();
    expect(screen.getByText("izuzu")).toBeInTheDocument();
    expect(screen.getByText("Go Fyugo")).toBeInTheDocument();
    expect(screen.getByText("Implemented")).toBeInTheDocument();
    expect(screen.getAllByText("Planned")).toHaveLength(3);
    expect(container.textContent).not.toMatch(/FYUniverse/i);
  });
});
