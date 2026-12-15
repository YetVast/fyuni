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
  hero: {
    eyebrow: "Digital Fyugo Platform",
    platformTag: "By Yet Vast Solutions",
    headline: "Enter the World of Fyugos.",
    description:
      "Discover curated Fyugos, challenge your mind, and launch playable interactive experiences directly inside FYUni.",
    primaryCta: "Explore Fyugos",
    secondaryCta: "Discover FYUni",
  },
  guestEntry: {
    cta: "Go as izuzu",
    caption: "No login need, just go and have fun",
    badge: "izuzu",
  },
  about: {
    heading: "About FYUni",
    summary:
      "FYUni is a digital platform built by Yet Vast Solutions to bring Fyugos—playable and upcoming interactive experiences—together in one cohesive destination.",
    platformArchitectureNote:
      "Playable Fyugos launch and run directly inside FYUni without forcing visitors across unrelated standalone websites or requiring an account before playing.",
    golocHeading: "GoLoc & Instant Guest Play",
    golocSummary:
      "GoLoc highlights every embedded, playable Fyugo inside FYUni, starting with 1s2d — Decode the Code. Anyone can jump straight in as an izuzu guest session with zero sign-up barriers while upcoming showcase Fyugos prepare for future release.",
  },
  footer: {
    description:
      "The unified digital platform for discovering and entering Fyugos, built by Yet Vast Solutions.",
    statusNote:
      "V0.1 Platform Release — 1s2d is playable inside GoLoc for izuzu guest sessions alongside six upcoming showcase Fyugos.",
  },
} as const;

export const PLATFORM_TERMINOLOGY: readonly TerminologyEntry[] = [
  {
    term: "FYUni",
    role: "Digital Fyugo Platform",
    description:
      "The unified online destination where visitors discover, browse, and enter playable Fyugos directly inside the platform.",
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
      "The discovery filter displaying Fyugos that are both playable and embedded directly inside FYUni, starting with 1s2d.",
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
  {
    term: "Fyuno Dev & Fyuniloc",
    role: "Creator & Local Tools",
    description:
      "Fyuniloc is the separate local runtime prototype; Fyuno Dev is the planned creator application kept distinct from FYUni.",
  },
] as const;

export const PLATFORM_ROADMAP: readonly RoadmapPhase[] = [
  {
    version: "V0 / V0.1",
    title: "Platform Foundation & First Playable Fyugo",
    status: "implemented",
    summary:
      "Public FYUni discovery platform, GoLoc embedded filtering, izuzu guest entry, and the first playable Fyugo: 1s2d — Decode the Code.",
    items: [
      "Homepage, Explore Fyugos catalogue, Fyugo detail overviews, and About routes",
      "GoLoc discovery filter derived strictly from playable and embedded implementation status",
      "Lightweight izuzu browser-session guest access with zero login barriers",
      "1s2d — Decode the Code embedded with 4–7 digit levels, 4-letter God Mode, and S/D decoding trail",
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
