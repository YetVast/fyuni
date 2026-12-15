import type { OneS2dDifficultyConfig, OneS2dDifficultyId } from "@/lib/fyugos/1s2d/types";

export const NUMERIC_CHARSET = "0123456789";
export const ALPHABET_CHARSET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export const ONES2D_DIFFICULTIES: readonly OneS2dDifficultyConfig[] = [
  {
    id: "easy",
    levelLabel: "Level 1",
    name: "Easy",
    optionLabel: "Easy — 4 digits",
    length: 4,
    characterKind: "digits",
    charset: NUMERIC_CHARSET,
    description: "4 unique digits (0–9)",
    isGodMode: false,
  },
  {
    id: "medium",
    levelLabel: "Level 2",
    name: "Medium",
    optionLabel: "Medium — 5 digits",
    length: 5,
    characterKind: "digits",
    charset: NUMERIC_CHARSET,
    description: "5 unique digits (0–9)",
    isGodMode: false,
  },
  {
    id: "hard",
    levelLabel: "Level 3",
    name: "Hard",
    optionLabel: "Hard — 6 digits",
    length: 6,
    characterKind: "digits",
    charset: NUMERIC_CHARSET,
    description: "6 unique digits (0–9)",
    isGodMode: false,
  },
  {
    id: "god",
    levelLabel: "God Mode",
    name: "God Mode",
    optionLabel: "God Mode — 7 letters",
    length: 7,
    characterKind: "alphabets",
    charset: ALPHABET_CHARSET,
    description: "7 unique letters (A–Z)",
    isGodMode: true,
  },
] as const;

const DIFFICULTY_BY_ID: Record<OneS2dDifficultyId, OneS2dDifficultyConfig> = {
  easy: ONES2D_DIFFICULTIES[0]!,
  medium: ONES2D_DIFFICULTIES[1]!,
  hard: ONES2D_DIFFICULTIES[2]!,
  god: ONES2D_DIFFICULTIES[3]!,
};

/**
 * Resolves the authoritative configuration for a 1s2d difficulty mode.
 */
export function getDifficultyConfig(difficultyId: OneS2dDifficultyId): OneS2dDifficultyConfig {
  return DIFFICULTY_BY_ID[difficultyId];
}
