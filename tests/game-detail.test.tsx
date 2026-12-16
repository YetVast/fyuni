import { render, screen } from "@testing-library/react";
import { notFound } from "next/navigation";
import { describe, expect, it } from "vitest";
import FyugoDetailPage, { generateMetadata, generateStaticParams } from "@/app/fyugos/[slug]/page";
import LegacyGameDetailRedirectPage from "@/app/games/[slug]/page";

describe("FYUni Fyugo Detail page (/fyugos/[slug]) and legacy redirects", () => {
  it("generates static params for showcase Fyugos and resolves metadata cleanly", async () => {
    const staticParams = generateStaticParams();
    expect(staticParams).toHaveLength(6);
    expect(staticParams.some((param) => param.slug === "1s2d")).toBe(false);
    expect(staticParams.some((param) => param.slug === "ultimate-tic-tac-toe")).toBe(false);
    expect(staticParams.some((param) => param.slug === "pandhidoku")).toBe(false);

    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: "number-nexus" }),
    });
    expect(metadata.title).toBe("Number Nexus");
    expect(metadata.openGraph?.title).toBe("Number Nexus — FYUni");
    expect(metadata.alternates?.canonical).toBe("/fyugos/number-nexus");
  });

  it("renders honest Coming Soon unavailable state and /fyugos breadcrumb for showcase entries", async () => {
    const view = await FyugoDetailPage({
      params: Promise.resolve({ slug: "brain-circuit" }),
    });
    const { container } = render(view);

    const heading = screen.getByRole("heading", { level: 1, name: "Brain Circuit" });
    expect(heading).toBeInTheDocument();
    expect(heading).toHaveClass("border-yetvast-indigo");
    expect(screen.getByText("Showcase Entry — Coming Soon")).toBeInTheDocument();
    expect(screen.getByText("No (Showcase Entry)")).toBeInTheDocument();
    expect(screen.getByText("Fyugo Information")).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/\bFYU-\d+\b/);
    expect(container.textContent).not.toMatch(/Guest Play/i);
    expect(container.textContent).not.toMatch(/\b(game|games)\b/i);

    const exploreLinks = screen.getAllByRole("link", { name: "Explore Fyugos" });
    expect(exploreLinks[0]).toHaveAttribute("href", "/fyugos");

    const comingSoonButton = screen.getByRole("button", { name: /Coming Soon/i });
    expect(comingSoonButton).toBeDisabled();
  });

  it("calls notFound for unknown slugs", async () => {
    await expect(
      FyugoDetailPage({
        params: Promise.resolve({ slug: "non-existent-fyugo" }),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFound).toHaveBeenCalled();
  });

  it("redirects legacy /games/[slug] routes to /fyugos equivalents and 404s unknown slugs", async () => {
    await expect(
      LegacyGameDetailRedirectPage({
        params: Promise.resolve({ slug: "number-nexus" }),
      }),
    ).rejects.toThrow("NEXT_REDIRECT:/fyugos/number-nexus");

    await expect(
      LegacyGameDetailRedirectPage({
        params: Promise.resolve({ slug: "1s2d" }),
      }),
    ).rejects.toThrow("NEXT_REDIRECT:/fyugos/1s2d");

    await expect(
      LegacyGameDetailRedirectPage({
        params: Promise.resolve({ slug: "ultimate-tic-tac-toe" }),
      }),
    ).rejects.toThrow("NEXT_REDIRECT:/fyugos/ultimate-tic-tac-toe");

    await expect(
      LegacyGameDetailRedirectPage({
        params: Promise.resolve({ slug: "pandhidoku" }),
      }),
    ).rejects.toThrow("NEXT_REDIRECT:/fyugos/pandhidoku");

    await expect(
      LegacyGameDetailRedirectPage({
        params: Promise.resolve({ slug: "non-existent" }),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
