import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  filterFyugosByCategory,
  getAllFyugos,
  getFeaturedFyugos,
  getFyugoBySlug,
  getFyugoCategories,
  getFyugoDisplayName,
  getFyugoHref,
  getFyugoStatusLabel,
  getGoLocFyugos,
  getRelatedFyugos,
  isGoLocEligible,
} from "@/data/fyugos";
import { FyugoSchema } from "@/types/fyugo";

describe("FYUni Fyugo catalogue and GoLoc eligibility", () => {
  it("contains 1s2d, Ultimate Tic-Tac-Toe, Pandhidoku, and the six showcase Fyugos with unique local artwork", () => {
    const fyugos = getAllFyugos();
    expect(fyugos).toHaveLength(9);

    const expectedNames = [
      "1s2d",
      "Ultimate Tic-Tac-Toe",
      "Pandhidoku",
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
      expect(artworks.has(fyugo.artwork)).toBe(false);
      expect(slugs.has(fyugo.slug)).toBe(false);
      artworks.add(fyugo.artwork);
      slugs.add(fyugo.slug);

      const diskPath = path.resolve(process.cwd(), "public", fyugo.artwork.replace(/^\//, ""));
      expect(fs.existsSync(diskPath)).toBe(true);
    }
  });

  it("derives GoLoc eligibility strictly from playable + embedded status, not featured flags", () => {
    const fyugos = getAllFyugos();
    const goLoc = getGoLocFyugos(fyugos);

    expect(goLoc).toHaveLength(3);
    expect(goLoc.map((item) => item.slug)).toEqual(["1s2d", "ultimate-tic-tac-toe", "pandhidoku"]);
    expect(getFyugoDisplayName(goLoc[0]!)).toBe("1s2d — Decode the Code");
    expect(getFyugoDisplayName(goLoc[1]!)).toBe(
      "Ultimate Tic-Tac-Toe — The Ultimate Strategy Challenge",
    );
    expect(getFyugoDisplayName(goLoc[2]!)).toBe("Pandhidoku — The Pig Logic Puzzle");
    expect(getFyugoStatusLabel(goLoc[0]!.status)).toBe("Playable");
    expect(getFyugoStatusLabel(goLoc[1]!.status)).toBe("Playable");
    expect(getFyugoStatusLabel(goLoc[2]!.status)).toBe("Playable");
    expect(goLoc[1]!.category).toBe("Strategy");
    expect(goLoc[1]!.executionMode).toBe("embedded");
    expect(goLoc[2]!.category).toBe("Puzzle");
    expect(goLoc[2]!.executionMode).toBe("embedded");

    expect(isGoLocEligible({ status: "playable", executionMode: "embedded" })).toBe(true);
    expect(isGoLocEligible({ status: "playable", executionMode: "external" })).toBe(false);
    expect(isGoLocEligible({ status: "playable", executionMode: "showcase" })).toBe(false);
    expect(isGoLocEligible({ status: "coming-soon", executionMode: "embedded" })).toBe(false);
    expect(isGoLocEligible({ status: "coming-soon", executionMode: "showcase" })).toBe(false);

    // Featured showcase Fyugos must not qualify for GoLoc.
    const featuredShowcase = getFeaturedFyugos().filter((item) => item.status === "coming-soon");
    expect(featuredShowcase.length).toBeGreaterThanOrEqual(2);
    for (const item of featuredShowcase) {
      expect(isGoLocEligible(item)).toBe(false);
    }
  });

  it("routes embedded playable Fyugos to their playable route and showcase entries to detail pages", () => {
    const oneS2d = getFyugoBySlug("1s2d");
    const ultimate = getFyugoBySlug("ultimate-tic-tac-toe");
    const pandhidoku = getFyugoBySlug("pandhidoku");
    const numberNexus = getFyugoBySlug("number-nexus");

    expect(oneS2d).toBeDefined();
    expect(ultimate).toBeDefined();
    expect(pandhidoku).toBeDefined();
    expect(numberNexus).toBeDefined();
    expect(getFyugoHref(oneS2d!)).toBe("/fyugos/1s2d");
    expect(getFyugoHref(ultimate!)).toBe("/fyugos/ultimate-tic-tac-toe");
    expect(getFyugoHref(pandhidoku!)).toBe("/fyugos/pandhidoku");
    expect(getFyugoHref(numberNexus!)).toBe("/fyugos/number-nexus");
  });

  it("enforces GoLoc schema invariants on playableRoute", () => {
    const validSample = getAllFyugos()[1]!;
    expect(() =>
      FyugoSchema.parse({
        ...validSample,
        status: "coming-soon",
        executionMode: "showcase",
        playableRoute: "/fyugos/fake",
      }),
    ).toThrow();

    expect(() =>
      FyugoSchema.parse({
        ...validSample,
        status: "playable",
        executionMode: "embedded",
        playableRoute: undefined,
      }),
    ).toThrow();
  });

  it("retains category metadata internally and validates category helpers safely", () => {
    const categories = getFyugoCategories();
    expect(categories).toHaveLength(6);
    expect(categories.some((category) => category.name === "Wordplay")).toBe(true);
    expect(categories.some((category) => category.name.includes("Game"))).toBe(false);

    const totalCount = categories.reduce((sum, category) => sum + category.count, 0);
    expect(totalCount).toBe(9);

    expect(filterFyugosByCategory("wordplay").activeCategory).toBe("wordplay");
    expect(filterFyugosByCategory("  LOGIC  ").fyugos.map((g) => g.slug)).toEqual([
      "1s2d",
      "brain-circuit",
    ]);
    expect(filterFyugosByCategory("puzzle").fyugos.map((g) => g.slug)).toEqual([
      "pandhidoku",
      "number-nexus",
    ]);
    expect(filterFyugosByCategory("strategy").fyugos.map((g) => g.slug)).toEqual([
      "ultimate-tic-tac-toe",
      "quantum-match",
    ]);

    expect(filterFyugosByCategory("../etc/passwd").activeCategory).toBe("all");
    expect(filterFyugosByCategory(undefined).fyugos).toHaveLength(9);

    const related = getRelatedFyugos("1s2d", 3);
    expect(related).toHaveLength(3);
    expect(related.some((item) => item.slug === "1s2d")).toBe(false);
  });
});
