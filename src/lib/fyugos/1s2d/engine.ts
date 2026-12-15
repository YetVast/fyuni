import { getDifficultyConfig } from "@/lib/fyugos/1s2d/config";
import type {
  DecodeClue,
  GuessValidationResult,
  OneS2dDifficultyId,
} from "@/lib/fyugos/1s2d/types";

/**
 * Returns an unbiased random integer in [0, maxExclusive) using Web Crypto when available.
 */
export function secureRandomInt(maxExclusive: number): number {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new Error(`Invalid random bound: ${maxExclusive}`);
  }

  const cryptoApi = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
  if (cryptoApi && typeof cryptoApi.getRandomValues === "function") {
    const uint32Range = 0x100000000;
    const unbiasedLimit = Math.floor(uint32Range / maxExclusive) * maxExclusive;
    const buffer = new Uint32Array(1);

    while (true) {
      cryptoApi.getRandomValues(buffer);
      const value = buffer[0]!;
      if (value < unbiasedLimit) {
        return value % maxExclusive;
      }
    }
  }

  return Math.floor(Math.random() * maxExclusive);
}

/**
 * Generates a unique-character secret code matching the selected difficulty's length and charset.
 */
export function generateSecretCode(
  difficultyId: OneS2dDifficultyId = "easy",
  randomIndex: (maxExclusive: number) => number = secureRandomInt,
): string {
  const config = getDifficultyConfig(difficultyId);
  const pool = [...config.charset];

  // Partial Fisher-Yates shuffle guarantees unique characters and uniform selection, including leading zero.
  for (let index = 0; index < config.length; index += 1) {
    const remaining = pool.length - index;
    const pickedOffset = randomIndex(remaining);
    const swapIndex = index + pickedOffset;
    const current = pool[index]!;
    pool[index] = pool[swapIndex]!;
    pool[swapIndex] = current;
  }

  return pool.slice(0, config.length).join("");
}

/**
 * Normalizes raw player input according to the active difficulty rules.
 */
export function normalizeGuessInput(rawInput: string, difficultyId: OneS2dDifficultyId): string {
  const trimmed = rawInput.trim();
  const config = getDifficultyConfig(difficultyId);
  return config.characterKind === "alphabets" ? trimmed.toUpperCase() : trimmed;
}

function hasRepeatedCharacters(value: string): boolean {
  return new Set(value).size !== value.length;
}

/**
 * Validates a player guess against length, character set, and uniqueness constraints.
 */
export function validateGuess(
  rawInput: string,
  difficultyId: OneS2dDifficultyId,
): GuessValidationResult {
  const config = getDifficultyConfig(difficultyId);
  const normalized = normalizeGuessInput(rawInput, difficultyId);
  const unitPlural = config.characterKind === "alphabets" ? "letters" : "digits";
  const unitSingular = config.characterKind === "alphabets" ? "letter" : "digit";

  if (normalized.length === 0) {
    return {
      valid: false,
      code: "empty",
      normalizedInput: normalized,
      message: `Enter ${config.length} unique ${unitPlural} to decode.`,
    };
  }

  const charsetPattern = config.characterKind === "alphabets" ? /^[A-Z]+$/ : /^[0-9]+$/;
  if (!charsetPattern.test(normalized)) {
    return {
      valid: false,
      code: "invalid-characters",
      normalizedInput: normalized,
      message:
        config.characterKind === "alphabets"
          ? "Invalid character type: God Mode accepts letters A–Z only."
          : "Invalid character type: numeric difficulties accept digits 0–9 only.",
    };
  }

  if (normalized.length > config.length) {
    return {
      valid: false,
      code: "wrong-length",
      normalizedInput: normalized,
      message: `Incorrect length: enter exactly ${config.length} ${unitPlural}.`,
    };
  }

  if (hasRepeatedCharacters(normalized)) {
    return {
      valid: false,
      code: "repeated-characters",
      normalizedInput: normalized,
      message: `Repeated ${unitPlural} are not allowed: every ${unitSingular} must be unique.`,
    };
  }

  if (normalized.length < config.length) {
    const remaining = config.length - normalized.length;
    return {
      valid: false,
      code: "missing-characters",
      normalizedInput: normalized,
      message: `Missing characters: enter ${remaining} more ${remaining === 1 ? unitSingular : unitPlural} (${normalized.length}/${config.length}).`,
    };
  }

  return {
    valid: true,
    normalizedGuess: normalized,
  };
}

/**
 * Scores a valid guess against the secret code into Spot-on (S) and Displaced (D) counts.
 * Guarantees each character is counted at most once (S = exact matches, D = common - S).
 */
export function scoreGuess(secretCode: string, guess: string): DecodeClue {
  if (secretCode.length !== guess.length) {
    throw new Error(
      `Cannot score guess of length ${guess.length} against code of length ${secretCode.length}.`,
    );
  }

  let spotOn = 0;
  const remainingSecretCounts = new Map<string, number>();
  const unmatchedGuessChars: string[] = [];

  for (let index = 0; index < secretCode.length; index += 1) {
    const secretChar = secretCode[index]!;
    const guessChar = guess[index]!;

    if (guessChar === secretChar) {
      spotOn += 1;
    } else {
      remainingSecretCounts.set(secretChar, (remainingSecretCounts.get(secretChar) ?? 0) + 1);
      unmatchedGuessChars.push(guessChar);
    }
  }

  let displaced = 0;
  for (const guessChar of unmatchedGuessChars) {
    const remaining = remainingSecretCounts.get(guessChar) ?? 0;
    if (remaining > 0) {
      displaced += 1;
      remainingSecretCounts.set(guessChar, remaining - 1);
    }
  }

  return { spotOn, displaced };
}

/**
 * Checks whether a clue represents a full win (all positions Spot-on and zero Displaced).
 */
export function isWinningClue(clue: DecodeClue, codeLength: number): boolean {
  return clue.spotOn === codeLength && clue.displaced === 0;
}

/**
 * Formats an elapsed duration in whole seconds as MM:SS.
 */
export function formatElapsedTime(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
