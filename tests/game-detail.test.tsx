import { render, screen } from "@testing-library/react";
import { notFound } from "next/navigation";
import { describe, expect, it } from "vitest";
import FyugoDetailPage, { generateMetadata, generateStaticParams } from "@/app/games/[slug]/page";

describe("FYUni Fyugo Detail page", () => {
  it("generates static params and metadata for valid Fyugos", async () => {
    const staticParams = generateStaticParams();
    expect(staticParams).toHaveLength(7);

    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: "1s2d" }),
    });
    expect(metadata.title).toBe("1s2d — Decode the Code");
    expect(metadata.openGraph?.title).toBe("1s2d — Decode the Code — FYUni");
  });

  it("renders a live Go Fyugo launch link for embedded playable 1s2d", async () => {
    const view = await FyugoDetailPage({
      params: Promise.resolve({ slug: "1s2d" }),
    });
    const { container } = render(view);

    expect(
      screen.getByRole("heading", { level: 1, name: "1s2d — Decode the Code" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Embedded & Playable inside FYUni (GoLoc)")).toBeInTheDocument();
    expect(screen.getByText("Yes (Playable Now)")).toBeInTheDocument();
    expect(screen.getByText("Fyugo Information")).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/\b(game|games)\b/i);

    const goLinks = screen.getAllByRole("link", { name: /^Go Fyugo$/i });
    expect(goLinks[0]).toHaveAttribute("href", "/fyugos/1s2d");
  });

  it("renders honest Coming Soon unavailable state for showcase entries", async () => {
    const view = await FyugoDetailPage({
      params: Promise.resolve({ slug: "brain-circuit" }),
    });
    render(view);

    expect(screen.getByRole("heading", { level: 1, name: "Brain Circuit" })).toBeInTheDocument();
    expect(screen.getByText("Showcase Entry — Coming Soon")).toBeInTheDocument();
    expect(screen.getByText("No (Showcase Entry)")).toBeInTheDocument();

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
});
