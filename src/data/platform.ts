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
    headline: "Welcome to FYUniverse",
    description:
      "Discover interactive experiences, challenge your mind, and explore the evolving world of FYUniverse through FYUni.",
    primaryCta: "Explore Fyugos",
    secondaryCta: "About FYUni",
  },
  guestEntry: {
    cta: "Go izuzu",
    caption: "Enter as izuzu for instant guest play with zero login required.",
    badge: "Go izuzu",
  },
  about: {
    heading: "About FYUni",
    summary:
      "FYUni is the digital platform within the broader FYUniverse gaming ecosystem by Yet Vast Solutions, bringing interactive experiences (Fyugos) together in one cohesive destination.",
    platformArchitectureNote:
      "Playable Fyugos launch and run directly inside FYUni without forcing visitors across unrelated standalone websites or requiring an account before playing.",
    golocHeading: "FYUniverse, GoLoc & Instant Guest Play",
    golocSummary:
      "While FYUniverse spans the broader gaming ecosystem, FYUni serves as its digital platform. GoLoc highlights embedded, playable Fyugos inside FYUni—including 1s2d — Decode the Code, Ultimate Tic-Tac-Toe, and Pandhidoku — The Pig Logic Puzzle—where anyone can play immediately as an izuzu guest.",
  },
  footer: {
    description:
      "The unified digital platform within FYUniverse for discovering and entering Fyugos, built by Yet Vast Solutions.",
    statusNote:
      "V0.1 Platform Release — 1s2d, Ultimate Tic-Tac-Toe, and Pandhidoku are playable inside GoLoc for izuzu guest sessions alongside six upcoming showcase Fyugos.",
  },
} as const;

export const PLATFORM_TERMINOLOGY: readonly TerminologyEntry[] = [
  {
    term: "FYUniverse",
    role: "Gaming Ecosystem",
    description:
      "The broader gaming ecosystem created under Yet Vast Solutions spanning interactive worlds, digital experiences, and communities.",
  },
  {
    term: "FYUni",
    role: "Digital Fyugo Platform",
    description:
      "The unified online destination within FYUniverse where visitors discover, browse, and enter playable Fyugos directly in the browser.",
  },
  {
    term: "Fyugo",
    role: "Interactive Experience",
    description:
      "An individual interactive experience hosted and presented within FYUni—either embedded and playable or previewed as an upcoming release.",
  },
  {
    term: "izuzu",
    role: "Guest Player (V0 / V0.1)",
    description:
      "A lightweight, anonymous guest identity allowing anyone to enter playable Fyugos immediately without authentication.",
  },
  {
    term: "GoLoc",
    role: "Embedded Discovery",
    description:
      "The discovery filter displaying Fyugos that are both playable and embedded directly inside FYUni, including 1s2d, Ultimate Tic-Tac-Toe, and Pandhidoku.",
  },
  {
    term: "Go Fyugo",
    role: "Primary Entry Action",
    description:
      "The unified card action that launches embedded playable Fyugos or opens detail overviews for upcoming showcase entries.",
  },
  {
    term: "Fyudee",
    role: "Identified Player (V2)",
    description:
      "An authenticated player identity planned for V2 via Yet Vast Auth with persisted progress and statistics.",
  },
  {
    term: "Fyudev",
    role: "Creator (Future)",
    description:
      "Independent creators and developers who will build and publish new Fyugos into FYUni.",
  },
] as const;

export const PLATFORM_ROADMAP: readonly RoadmapPhase[] = [
  {
    version: "V0 / V0.1",
    title: "Platform Foundation & Embedded Playable Fyugos",
    status: "implemented",
    summary:
      "Minimal FYUniverse welcome, /fyugos discovery with GoLoc, izuzu guest entry, 1s2d — Decode the Code, Ultimate Tic-Tac-Toe, and Pandhidoku — The Pig Logic Puzzle.",
    items: [
      "Welcome to FYUniverse homepage, /fyugos catalogue, /fyugos/[slug] overviews, and About routes",
      "GoLoc discovery filter derived strictly from playable and embedded implementation status",
      "Lightweight izuzu browser-session guest access with zero login barriers",
      "1s2d — Decode the Code with Easy/Medium/Hard (4–6 digits), 7-letter God Mode, live timer, and newest-first history",
      "Ultimate Tic-Tac-Toe — The Ultimate Strategy Challenge with 1 Fyudee AI mode and 2 Fyudees local play across nine 3×3 micro boards",
      "Pandhidoku — The Pig Logic Puzzle with 49 Levels (5×5 to 11×11), Random mode (7×7 to 11×11), Manual/Automatic/I'm Pro tail markers, Info region opacity (2x–10x, default 5x), Reveal confirmation, and unique-solution spatial puzzle generation",
    ],
  },
  {
    version: "V1",
    title: "Expanded Playable Fyugos",
    status: "planned",
    summary: "Bring additional showcase Fyugos online inside a shared FYUni runtime.",
    items: [
      "Multiple playable Fyugos hosted directly inside FYUni",
      "Shared runtime launcher with loading, error boundary, and consistent exit flow",
      "Structured runtime manifests alongside existing catalogue metadata",
    ],
  },
  {
    version: "V2",
    title: "Fyudee Identity & Progress",
    status: "planned",
    summary: "Yet Vast Auth integration and persistent Fyudee player progression.",
    items: [
      "Fyudee sign-in and profiles via Yet Vast Auth",
      "Server-verified score persistence, round history, and player statistics",
      "Leaderboards and achievement foundations",
    ],
  },
  {
    version: "Future",
    title: "Creator Ecosystem",
    status: "planned",
    summary: "Fyudev publishing pipeline powered by the standalone Fyuno Dev application.",
    items: [
      "Fyudev creator identity and publishing workflows",
      "Standalone Fyuno Dev application with YAI Studio integration",
      "Fyugo creation, validation, and publishing into FYUni",
    ],
  },
] as const;
