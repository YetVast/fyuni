export interface TerminologyEntry {
  term: string;
  role: string;
  description: string;
}

export interface RoadmapPhase {
  version: string;
  title: string;
  status: "implemented" | "planned";
  summary: string;
  items: string[];
}

export const PLATFORM_COPY = {
  brandName: "FYUni",
  parentOrg: "Yet Vast Solutions",
  ecosystemName: "FYUniverse",
  hero: {
    eyebrow: "Digital Gaming Platform",
    ecosystemTag: "Part of FYUniverse",
    headline: "Enter the World of Games.",
    description:
      "Discover games, challenge your mind and explore new digital experiences on FYUni.",
    primaryCta: "Explore Games",
    secondaryCta: "Discover FYUni",
  },
  about: {
    heading: "About FYUni",
    summary:
      "FYUni is a digital gaming destination built to bring games and interactive experiences together in one place. Discover new Fyugos, explore different categories and experience a growing collection of games.",
    platformArchitectureNote:
      "FYUni is engineered to evolve into a unified digital platform where Fyugos launch and run directly inside one cohesive destination rather than scattering players across disconnected standalone apps.",
    ecosystemHeading: "FYUni inside the FYUniverse Ecosystem",
    ecosystemSummary:
      "FYUni is the online digital gaming platform within FYUniverse, the wider gaming ecosystem created under Yet Vast Solutions. While FYUniverse encompasses broader long-term gaming horizons across online experiences, community spaces, and creator initiatives, FYUni focuses on delivering the unified digital destination for discovering and playing Fyugos online.",
  },
  footer: {
    description:
      "The digital gaming platform within the FYUniverse ecosystem, built by Yet Vast Solutions.",
    statusNote:
      "V0 Public Platform Foundation — showcase Fyugos are previewed prior to V1 runtime launch.",
  },
} as const;

export const PLATFORM_TERMINOLOGY: readonly TerminologyEntry[] = [
  {
    term: "FYUni",
    role: "Digital Gaming Platform",
    description:
      "The unified online destination where players discover, browse, and eventually play games directly inside the platform.",
  },
  {
    term: "Fyugo",
    role: "Individual Game",
    description: "An individual game or interactive experience hosted and presented within FYUni.",
  },
  {
    term: "Fyudee",
    role: "Player",
    description: "A player exploring and experiencing Fyugos across the FYUni platform.",
  },
  {
    term: "FYUniverse",
    role: "Broader Gaming Ecosystem",
    description:
      "The wider gaming ecosystem under Yet Vast Solutions spanning digital platforms, communities, and future creator initiatives.",
  },
  {
    term: "Fyudev",
    role: "Game Creator (Future)",
    description:
      "Independent creators and developers building and publishing new Fyugos into the ecosystem.",
  },
  {
    term: "Fyuno Dev & Fyuniloc",
    role: "Creator & Local Prototype Tools",
    description:
      "Fyuniloc is the separate local runtime prototype; Fyuno Dev is the planned creator application kept distinct from the player platform.",
  },
] as const;

export const PLATFORM_ROADMAP: readonly RoadmapPhase[] = [
  {
    version: "V0",
    title: "Public Platform Foundation",
    status: "implemented",
    summary:
      "Public-facing FYUni discovery website, brand identity, and curated showcase catalogue.",
    items: [
      "Public homepage and dedicated Explore Games & About routes",
      "Six curated showcase Fyugos across Puzzle, Memory, Word Game, Strategy, Adventure, and Logic",
      "Category browsing and reusable Fyugo detail pages with honest Coming Soon indicators",
    ],
  },
  {
    version: "V1",
    title: "Playable Fyugos",
    status: "planned",
    summary: "Shared in-platform game execution environment inside FYUni.",
    items: [
      "Playable Fyugos hosted directly within FYUni",
      "Consistent game launcher with loading, error, and exit states",
      "Structured game definitions interpreted by a shared runtime",
    ],
  },
  {
    version: "V2",
    title: "Player Identity & Progress",
    status: "planned",
    summary: "Yet Vast Auth integration and persistent Fyudee progression.",
    items: [
      "Fyudee sign-in and profiles via Yet Vast Auth",
      "Score persistence, game history, and player statistics",
      "Leaderboards and achievement foundations",
    ],
  },
  {
    version: "Future",
    title: "Creator Ecosystem",
    status: "planned",
    summary: "Fyudev publishing pipeline powered by the separate Fyuno Dev application.",
    items: [
      "Fyudev creator identity and publishing workflows",
      "Standalone Fyuno Dev application with YAI Studio integration",
      "Game creation, validation, and publishing into FYUni",
    ],
  },
] as const;
