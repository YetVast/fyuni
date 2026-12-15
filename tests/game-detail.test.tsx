import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import FyugoDetailPage, { generateMetadata, generateStaticParams } from "@/app/games/[slug]/page";

const { mockNotFound } = vi.hoisted(() => ({
  mockNotFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

vi.mock("next/navigation", () => ({
  notFound: mockNotFound,
}));

describe("FYUni Game Detail page", () => {
  it("generates static params and metadata for valid Fyugos", async () => {
    const staticParams = generateStaticParams();
    expect(staticParams).toHaveLength(6);

    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: "number-nexus" }),
    });
    expect(metadata.title).toBe("Number Nexus");
    expect(metadata.openGraph?.title).toBe("Number Nexus — FYUni");
  });

  it("renders showcase availability details without fake play functionality", async () => {
    const view = await FyugoDetailPage({
      params: Promise.resolve({ slug: "brain-circuit" }),
    });
    render(view);

    expect(screen.getByRole("heading", { level: 1, name: "Brain Circuit" })).toBeInTheDocument();
    expect(screen.getByText("Showcase Entry — Not Yet Playable in V0")).toBeInTheDocument();
    expect(screen.getByText("No (Showcase Entry)")).toBeInTheDocument();

    const playButton = screen.getByRole("button", { name: /Coming Soon · Planned for V1/i });
    expect(playButton).toBeDisabled();
  });

  it("calls notFound for unknown slugs", async () => {
    await expect(
      FyugoDetailPage({
        params: Promise.resolve({ slug: "non-existent-game" }),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mockNotFound).toHaveBeenCalled();
  });
});
