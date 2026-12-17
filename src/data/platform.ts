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
    cta: "Go as izuzu",
    caption: "No login needed, just go and have fun.",
    badge: "Go as izuzu",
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
      "V1 Platform Release — 1s2d, Ultimate Tic-Tac-Toe, and Pandhidoku are playable inside GoLoc for izuzu guests and optional Yet Vast Auth Fyudee sessions alongside six upcoming showcase Fyugos.",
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
    role: "Guest Player",
    description:
      "A first-class, anonymous guest identity allowing anyone to enter playable Fyugos immediately without signing in—no login needed, just go and have fun.",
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
    role: "Authenticated Player (V1)",
    description:
      "A player authenticated optionally via central Yet Vast Auth, establishing a verified yvUserId without making login a barrier to play.",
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
    title: "Optional Yet Vast Auth (Fyudee) & Fyudee Stats/History",
    status: "implemented",
    summary:
      "Optional central Yet Vast Auth integration for Fyudee identity and personal per-Fyugo statistics & history while preserving frictionless izuzu guest play.",
    items: [
      "Optional Fyudee sign-in via central Yet Vast Auth (PKCE S256, server-side code exchange, JWKS assertion verification, and host-bound FYUni session cookies)",
      "Personal per-Fyugo statistics (fyudeegostats) and cursor-paginated gameplay history (fyudeegohistory) accessed server-side via Firebase Admin SDK",
      "First-class izuzu guest access ('Go as izuzu' — No login needed, just go and have fun) completely decoupled from gameplay",
      "Safe sign-out returning authenticated Fyudees cleanly to guest play without disrupting public navigation",
    ],
  },
  {
    version: "V2",
    title: "Global Leaderboards & Achievements",
    status: "planned",
    summary: "All-Fyudee leaderboards, player comparisons, and achievements.",
    items: [
      "All-Fyudee leaderboards, public game statistics, and global analytics",
      "Player profiles and cross-device in-progress synchronization",
      "Achievements and social player comparisons",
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
