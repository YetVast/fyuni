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
    description: "4 digits (0–9)",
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
    description: "5 digits (0–9)",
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
    description: "6 digits (0–9)",
    isGodMode: false,
  },
  {
    id: "expert",
    levelLabel: "Level 4",
    name: "Expert",
    optionLabel: "Expert — 7 digits",
    length: 7,
    characterKind: "digits",
    charset: NUMERIC_CHARSET,
    description: "7 digits (0–9)",
    isGodMode: false,
  },
  {
    id: "god",
    levelLabel: "God Mode",
    name: "God Mode",
    optionLabel: "God Mode — 4 unique alphabetic characters",
    length: 4,
    characterKind: "alphabets",
    charset: ALPHABET_CHARSET,
    description: "4 alphabets (A–Z)",
    isGodMode: true,
  },
] as const;

const DIFFICULTY_BY_ID: Record<OneS2dDifficultyId, OneS2dDifficultyConfig> = {
  easy: ONES2D_DIFFICULTIES[0]!,
  medium: ONES2D_DIFFICULTIES[1]!,
  hard: ONES2D_DIFFICULTIES[2]!,
  expert: ONES2D_DIFFICULTIES[3]!,
  god: ONES2D_DIFFICULTIES[4]!,
};

/**
 * Resolves the authoritative configuration for a 1s2d difficulty mode.
 */
export function getDifficultyConfig(difficultyId: OneS2dDifficultyId): OneS2dDifficultyConfig {
  return DIFFICULTY_BY_ID[difficultyId];
}
