import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  filterFyugosByCategory,
  getAllFyugos,
  getFeaturedFyugos,
  getFyugoBySlug,
  getFyugoCategories,
  getFyugoStatusLabel,
  getRelatedFyugos,
} from "@/data/fyugos";

describe("FYUni Fyugo catalogue data", () => {
  it("contains the six canonical default Fyugos with coming-soon status and unique local artwork", () => {
    const fyugos = getAllFyugos();
    expect(fyugos).toHaveLength(6);

    const expectedNames = [
      "Number Nexus",
      "Memory Matrix",
      "Word Forge",
      "Quantum Match",
      "Pixel Quest",
      "Brain Circuit",
    ];
    expect(fyugos.map((item) => item.name)).toEqual(expectedNames);

    const artworks = new Set<string>();
    const slugs = new Set<string>();

    for (const fyugo of fyugos) {
      expect(fyugo.status).toBe("coming-soon");
      expect(getFyugoStatusLabel(fyugo.status)).toBe("Coming Soon");
      expect(artworks.has(fyugo.artwork)).toBe(false);
      expect(slugs.has(fyugo.slug)).toBe(false);
      artworks.add(fyugo.artwork);
      slugs.add(fyugo.slug);

      const diskPath = path.resolve(process.cwd(), "public", fyugo.artwork.replace(/^\//, ""));
      expect(fs.existsSync(diskPath)).toBe(true);
    }
  });

  it("returns curated featured Fyugos and accurate category counts", () => {
    const featured = getFeaturedFyugos();
    expect(featured.length).toBeGreaterThanOrEqual(3);
    expect(featured.every((item) => item.featured)).toBe(true);

    const categories = getFyugoCategories();
    expect(categories).toHaveLength(6);
    const totalCount = categories.reduce((sum, category) => sum + category.count, 0);
    expect(totalCount).toBe(6);
  });

  it("validates category filters and falls back safely for untrusted values", () => {
    expect(filterFyugosByCategory("puzzle")).toMatchObject({
      activeCategory: "puzzle",
    });
    expect(filterFyugosByCategory("puzzle").fyugos.map((g) => g.slug)).toEqual(["number-nexus"]);

    expect(filterFyugosByCategory("  WORD-GAME  ").activeCategory).toBe("word-game");

    const invalidInputs = [undefined, null, "", "../etc/passwd", "<script>", ["memory", "logic"]];
    for (const input of invalidInputs) {
      const result = filterFyugosByCategory(input);
      if (Array.isArray(input)) {
        expect(result.activeCategory).toBe("memory");
      } else {
        expect(result.activeCategory).toBe("all");
        expect(result.fyugos).toHaveLength(6);
      }
    }
  });

  it("looks up Fyugos safely by slug and excludes current item from related entries", () => {
    const found = getFyugoBySlug("PIXEL-QUEST");
    expect(found?.name).toBe("Pixel Quest");
    expect(found?.category).toBe("Adventure");

    expect(getFyugoBySlug("../secret")).toBeUndefined();
    expect(getFyugoBySlug("unknown-game")).toBeUndefined();

    const related = getRelatedFyugos("pixel-quest", 3);
    expect(related).toHaveLength(3);
    expect(related.some((item) => item.slug === "pixel-quest")).toBe(false);
  });
});
