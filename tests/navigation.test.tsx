import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AboutPage from "@/app/about/page";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { getAllFyugos } from "@/data/fyugos";

describe("FYUni navigation, theming, footer, and about page", () => {
  it("renders primary navigation and clearly non-functional V2 player indicator", () => {
    render(<SiteHeader />);

    expect(screen.getByRole("link", { name: /FYUni/i })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Explore Games" })).toHaveAttribute("href", "/games");
    expect(screen.getByRole("link", { name: "Categories" })).toHaveAttribute(
      "href",
      "/games#categories",
    );
    expect(screen.getByRole("link", { name: "About" })).toHaveAttribute("href", "/about");

    const upcomingAuthButton = screen.getByRole("button", { name: /Fyudee · V2/i });
    expect(upcomingAuthButton).toBeDisabled();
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

  it("renders footer attribution and all six Fyugo links without fabricated contacts", () => {
    render(<SiteFooter fyugos={getAllFyugos()} />);

    expect(screen.getByText(/Yet Vast Solutions\. All rights reserved\./i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Number Nexus" })).toHaveAttribute(
      "href",
      "/games/number-nexus",
    );
    expect(screen.getByRole("link", { name: "About FYUni" })).toHaveAttribute("href", "/about");
    expect(screen.queryByRole("link", { name: /@/i })).not.toBeInTheDocument();
  });

  it("renders About page terminology and honest V0 vs planned roadmap", () => {
    render(<AboutPage />);

    expect(screen.getByRole("heading", { level: 1, name: "About FYUni" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Platform Terminology" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Platform Roadmap" })).toBeInTheDocument();
    expect(screen.getByText("Implemented")).toBeInTheDocument();
    expect(screen.getAllByText("Planned")).toHaveLength(3);
  });
});
