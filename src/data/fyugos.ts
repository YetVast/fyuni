import { z } from "zod";
import {
  FyugoCategoryMetaSchema,
  FyugoCategorySlugSchema,
  FyugoSchema,
  type Fyugo,
  type FyugoCategory,
  type FyugoCategoryMeta,
  type FyugoCategorySlug,
  type FyugoStatus,
} from "@/types/fyugo";

const RAW_FYUGOS: unknown[] = [
  {
    id: "fyugo-1s2d",
    slug: "1s2d",
    code: "FYU-07",
    name: "1s2d",
    subtitle: "Decode the Code",
    tagline: "Crack the hidden code using Spot-on and Displaced feedback.",
    description:
      "A precision number and logic code-breaking puzzle with 4–6 digit modes and 7-letter God Mode.",
    overview:
      "1s2d — Decode the Code challenges you to deduce a secret sequence with zero repeated characters. Read Spot-on (S) and Displaced (D) clues across your attempts history, progress from 4-digit Easy up to 6-digit Hard, or test yourself in 7-letter God Mode.",
    category: "Logic",
    categorySlug: "logic",
    artwork: "/images/fyugos/1s2d.jpg",
    artworkAlt:
      "Sleek obsidian code-breaking console with glowing indigo-violet cipher grid and luminous yellow code slots",
    visualDirection: "Code-breaking console with high-contrast glyph slots and S/D clue markers",
    status: "playable",
    executionMode: "embedded",
    playableRoute: "/fyugos/1s2d",
    featured: true,
    playerMode: "izuzu · Guest Play",
    sessionStyle: "Code-Breaking Rounds · Embedded",
    runtimeTarget: "FYUni Embedded Runtime (GoLoc)",
  },
  {
    id: "fyugo-number-nexus",
    slug: "number-nexus",
    code: "FYU-01",
    name: "Number Nexus",
    tagline: "Precision numerical deduction in an interconnected grid.",
    description: "Challenge your numerical reasoning through an engaging number puzzle.",
    overview:
      "Number Nexus invites players to trace arithmetic relationships, balance numerical sequences, and unlock structured grid pathways inside a calm, high-contrast puzzle space.",
    category: "Puzzle",
    categorySlug: "puzzle",
    artwork: "/images/fyugos/number-nexus.jpg",
    artworkAlt:
      "Futuristic geometric grid with luminous indigo-violet and yellow numerical puzzle nodes in dark architectural space",
    visualDirection: "Futuristic numerical puzzle artwork",
    status: "coming-soon",
    executionMode: "showcase",
    featured: true,
    playerMode: "Single Player",
    sessionStyle: "Focused Rounds · Browser",
    runtimeTarget: "FYUni Shared Runtime (Planned V1)",
  },
  {
    id: "fyugo-memory-matrix",
    slug: "memory-matrix",
    code: "FYU-02",
    name: "Memory Matrix",
    tagline: "Track evolving luminous patterns across escalating grids.",
    description: "Test your memory by identifying and remembering changing patterns.",
    overview:
      "Memory Matrix challenges visual recall and spatial concentration as illuminated tile configurations shift, layer, and test how accurately a player can reconstruct each sequence.",
    category: "Memory",
    categorySlug: "memory",
    artwork: "/images/fyugos/memory-matrix.jpg",
    artworkAlt:
      "Isometric dark matrix board illuminated with glowing colourful indigo, yellow, cyan, and emerald tiles",
    visualDirection: "Colourful glowing tiles",
    status: "coming-soon",
    executionMode: "showcase",
    featured: true,
    playerMode: "Single Player",
    sessionStyle: "Quick Recall · Browser",
    runtimeTarget: "FYUni Shared Runtime (Planned V1)",
  },
  {
    id: "fyugo-word-forge",
    slug: "word-forge",
    code: "FYU-03",
    name: "Word Forge",
    tagline: "Shape precision vocabulary from shifting letter clusters.",
    description: "Explore vocabulary and solve word-based challenges.",
    overview:
      "Word Forge blends structured lexicon puzzles with tactile letter construction, encouraging players to spot roots, chains, and clever combinations under clean rules.",
    category: "Wordplay",
    categorySlug: "wordplay",
    artwork: "/images/fyugos/word-forge.jpg",
    artworkAlt:
      "Floating dark metallic alphabet letter tiles suspended above an indigo-violet grid with warm yellow highlights",
    visualDirection: "Floating alphabet tiles",
    status: "coming-soon",
    executionMode: "showcase",
    featured: false,
    playerMode: "Single Player",
    sessionStyle: "Daily & Freeplay · Browser",
    runtimeTarget: "FYUni Shared Runtime (Planned V1)",
  },
  {
    id: "fyugo-quantum-match",
    slug: "quantum-match",
    code: "FYU-04",
    name: "Quantum Match",
    tagline: "Align geometric states and outthink cascading combinations.",
    description: "Discover matching combinations and improve your strategic thinking.",
    overview:
      "Quantum Match pairs clean geometric symmetry with forward-looking tactical decisions, rewarding players who anticipate chain alignments several moves ahead.",
    category: "Strategy",
    categorySlug: "strategy",
    artwork: "/images/fyugos/quantum-match.jpg",
    artworkAlt:
      "Interlocking abstract geometric crystal prisms and orbital alignment planes in indigo-violet and luminous yellow",
    visualDirection: "Abstract geometric artwork",
    status: "coming-soon",
    executionMode: "showcase",
    featured: false,
    playerMode: "Single Player",
    sessionStyle: "Tactical Sessions · Browser",
    runtimeTarget: "FYUni Shared Runtime (Planned V1)",
  },
  {
    id: "fyugo-pixel-quest",
    slug: "pixel-quest",
    code: "FYU-05",
    name: "Pixel Quest",
    tagline: "Traverse a handcrafted pixel world built for exploration.",
    description: "Explore a pixel-inspired world through interactive adventures.",
    overview:
      "Pixel Quest brings narrative discovery and retro environmental storytelling to FYUni, guiding players across beacon-lit citadels, stone ruins, and interactive encounters.",
    category: "Adventure",
    categorySlug: "adventure",
    artwork: "/images/fyugos/pixel-quest.jpg",
    artworkAlt:
      "Retro pixel-art twilight citadel landscape with stone archways, winding paths, and glowing yellow beacon lanterns",
    visualDirection: "Retro pixel-art environment",
    status: "coming-soon",
    executionMode: "showcase",
    featured: false,
    playerMode: "Single Player",
    sessionStyle: "Story Chapters · Browser",
    runtimeTarget: "FYUni Shared Runtime (Planned V1)",
  },
  {
    id: "fyugo-brain-circuit",
    slug: "brain-circuit",
    code: "FYU-06",
    name: "Brain Circuit",
    tagline: "Route live signals through interconnected logic networks.",
    description: "Solve logical challenges by connecting and arranging components.",
    overview:
      "Brain Circuit turns deductive reasoning into tactile system design, asking players to wire relays, arrange logic gates, and complete clean signal circuits without wasted links.",
    category: "Logic",
    categorySlug: "logic",
    artwork: "/images/fyugos/brain-circuit.jpg",
    artworkAlt:
      "Matte dark electronic circuit board with luminous yellow signal traces and indigo-violet geometric logic nodes",
    visualDirection: "Electronic circuits and connected nodes",
    status: "coming-soon",
    executionMode: "showcase",
    featured: false,
    playerMode: "Single Player",
    sessionStyle: "Progressive Levels · Browser",
    runtimeTarget: "FYUni Shared Runtime (Planned V1)",
  },
];

const FyugoCatalogueSchema = z.array(FyugoSchema);

const CATEGORY_DESCRIPTIONS: Record<
  FyugoCategorySlug,
  { name: FyugoCategory; description: string }
> = {
  puzzle: {
    name: "Puzzle",
    description: "Structured reasoning challenges built around patterns, numbers, and rules.",
  },
  memory: {
    name: "Memory",
    description: "Pattern recall and visual sequence trials that sharpen focus.",
  },
  wordplay: {
    name: "Wordplay",
    description: "Vocabulary, letter construction, and language-based problem solving.",
  },
  strategy: {
    name: "Strategy",
    description: "Tactical matching and forward-planning geometric experiences.",
  },
  adventure: {
    name: "Adventure",
    description: "World exploration, discovery, and atmospheric interactive journeys.",
  },
  logic: {
    name: "Logic",
    description: "Component routing, code deduction, and systematic reasoning challenges.",
  },
};

const STATUS_LABELS: Record<FyugoStatus, string> = {
  playable: "Playable",
  "coming-soon": "Coming Soon",
};

const VALIDATED_FYUGOS: readonly Fyugo[] = Object.freeze(FyugoCatalogueSchema.parse(RAW_FYUGOS));

const CategoryFilterInputSchema = z.union([z.literal("all"), FyugoCategorySlugSchema]);

/**
 * Authoritative selector determining whether a Fyugo belongs to GoLoc.
 * A Fyugo is GoLoc-eligible only when it is both playable and embedded within FYUni.
 */
export function isGoLocEligible(fyugo: Pick<Fyugo, "status" | "executionMode">): boolean {
  return fyugo.status === "playable" && fyugo.executionMode === "embedded";
}

/**
 * Returns all embedded, playable Fyugos eligible for GoLoc discovery.
 */
export function getGoLocFyugos(fyugos: readonly Fyugo[] = VALIDATED_FYUGOS): Fyugo[] {
  return fyugos.filter(isGoLocEligible);
}

/**
 * Resolves the authoritative primary destination for a Fyugo card or CTA.
 * Embedded playable Fyugos navigate to their playable route; showcase entries open their detail page.
 */
export function getFyugoHref(
  fyugo: Pick<Fyugo, "slug" | "status" | "executionMode" | "playableRoute">,
): string {
  if (isGoLocEligible(fyugo) && fyugo.playableRoute) {
    return fyugo.playableRoute;
  }
  return `/fyugos/${fyugo.slug}`;
}

/**
 * Formats the display title of a Fyugo, including its subtitle when defined.
 */
export function getFyugoDisplayName(fyugo: Pick<Fyugo, "name" | "subtitle">): string {
  return fyugo.subtitle ? `${fyugo.name} — ${fyugo.subtitle}` : fyugo.name;
}

/**
 * Returns the complete validated FYUni Fyugo catalogue.
 */
export function getAllFyugos(): readonly Fyugo[] {
  return VALIDATED_FYUGOS;
}

/**
 * Returns the curated featured Fyugos highlighted on the platform homepage.
 */
export function getFeaturedFyugos(): Fyugo[] {
  return VALIDATED_FYUGOS.filter((fyugo) => fyugo.featured);
}

/**
 * Looks up a single Fyugo by its URL-safe slug.
 */
export function getFyugoBySlug(slug: string): Fyugo | undefined {
  const normalized = slug.trim().toLowerCase();
  if (!/^[a-z0-9-]+$/.test(normalized)) {
    return undefined;
  }
  return VALIDATED_FYUGOS.find((fyugo) => fyugo.slug === normalized);
}

/**
 * Returns category metadata retained for internal organization and future discovery.
 */
export function getFyugoCategories(): readonly FyugoCategoryMeta[] {
  const entries = (
    Object.entries(CATEGORY_DESCRIPTIONS) as [
      FyugoCategorySlug,
      { name: FyugoCategory; description: string },
    ][]
  ).map(([slug, meta]) => ({
    slug,
    name: meta.name,
    description: meta.description,
    count: VALIDATED_FYUGOS.filter((fyugo) => fyugo.categorySlug === slug).length,
  }));

  return z.array(FyugoCategoryMetaSchema).parse(entries);
}

/**
 * Validates a raw category query value and returns matching Fyugos.
 * Untrusted or unknown category inputs safely fall back to `"all"`.
 */
export function filterFyugosByCategory(rawCategory: string | string[] | undefined | null): {
  activeCategory: FyugoCategorySlug | "all";
  fyugos: Fyugo[];
} {
  const candidate = Array.isArray(rawCategory) ? rawCategory[0] : rawCategory;
  const parsed = CategoryFilterInputSchema.safeParse(candidate?.trim().toLowerCase());
  const activeCategory = parsed.success ? parsed.data : "all";

  if (activeCategory === "all") {
    return { activeCategory: "all", fyugos: [...VALIDATED_FYUGOS] };
  }

  return {
    activeCategory,
    fyugos: VALIDATED_FYUGOS.filter((fyugo) => fyugo.categorySlug === activeCategory),
  };
}

/**
 * Maps a Fyugo availability status code to a user-facing label.
 */
export function getFyugoStatusLabel(status: FyugoStatus): string {
  return STATUS_LABELS[status];
}

/**
 * Returns related Fyugos excluding the active item for detail page discovery.
 */
export function getRelatedFyugos(currentSlug: string, limit = 3): Fyugo[] {
  return VALIDATED_FYUGOS.filter((fyugo) => fyugo.slug !== currentSlug).slice(0, limit);
}
