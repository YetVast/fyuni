import { describe, expect, it } from "vitest";
import { ONES2D_DIFFICULTIES } from "@/lib/fyugos/1s2d/config";
import {
  formatElapsedTime,
  generateSecretCode,
  isWinningClue,
  normalizeGuessInput,
  scoreGuess,
  validateGuess,
} from "@/lib/fyugos/1s2d/engine";
import {
  createInitialRoundState,
  getPublicRoundSnapshot,
  oneS2dRoundReducer,
} from "@/lib/fyugos/1s2d/game-state";
import type { OneS2dDifficultyId } from "@/lib/fyugos/1s2d/types";

describe("1s2d code generation", () => {
  it("generates unique codes with exact lengths and character sets across all four difficulties", () => {
    const expectedSpecs: Array<{ id: OneS2dDifficultyId; length: number; pattern: RegExp }> = [
      { id: "easy", length: 4, pattern: /^[0-9]{4}$/ },
      { id: "medium", length: 5, pattern: /^[0-9]{5}$/ },
      { id: "hard", length: 6, pattern: /^[0-9]{6}$/ },
      { id: "god", length: 7, pattern: /^[A-Z]{7}$/ },
    ];

    expect(ONES2D_DIFFICULTIES.map((mode) => mode.id)).toEqual(["easy", "medium", "hard", "god"]);

    for (const spec of expectedSpecs) {
      for (let sample = 0; sample < 60; sample += 1) {
        const code = generateSecretCode(spec.id);
        expect(code).toHaveLength(spec.length);
        expect(code).toMatch(spec.pattern);
        expect(new Set(code).size).toBe(spec.length);
      }
    }
  });

  it("supports leading zero in numeric difficulties", () => {
    const leadingZeroCode = generateSecretCode("easy", () => 0);
    expect(leadingZeroCode).toBe("0123");
    expect(leadingZeroCode.startsWith("0")).toBe(true);
  });
});

describe("1s2d S/D scoring and timer formatting", () => {
  it("calculates exact, displaced, zero, mixed, and winning clues without double-counting", () => {
    expect(scoreGuess("5234", "4631")).toEqual({ spotOn: 1, displaced: 1 });
    expect(scoreGuess("5234", "5231")).toEqual({ spotOn: 3, displaced: 0 });
    expect(scoreGuess("5234", "5234")).toEqual({ spotOn: 4, displaced: 0 });
    expect(scoreGuess("5234", "1678")).toEqual({ spotOn: 0, displaced: 0 });
    expect(scoreGuess("5234", "4325")).toEqual({ spotOn: 0, displaced: 4 });

    expect(scoreGuess("01234", "02156")).toEqual({ spotOn: 1, displaced: 2 });
    expect(scoreGuess("012345", "543210")).toEqual({ spotOn: 0, displaced: 6 });

    // 7-letter God Mode scoring
    expect(scoreGuess("ABCDEFG", "ABGFEDC")).toEqual({ spotOn: 3, displaced: 4 });
    expect(scoreGuess("ABCDEFG", "ABGCFHI")).toEqual({ spotOn: 2, displaced: 3 });
    expect(scoreGuess("ABCDEFG", "ABCDEFG")).toEqual({ spotOn: 7, displaced: 0 });

    expect(isWinningClue({ spotOn: 4, displaced: 0 }, 4)).toBe(true);
    expect(isWinningClue({ spotOn: 3, displaced: 1 }, 4)).toBe(false);
    expect(isWinningClue({ spotOn: 7, displaced: 0 }, 7)).toBe(true);
  });

  it("formats elapsed seconds into MM:SS", () => {
    expect(formatElapsedTime(0)).toBe("00:00");
    expect(formatElapsedTime(5)).toBe("00:05");
    expect(formatElapsedTime(65)).toBe("01:05");
    expect(formatElapsedTime(600)).toBe("10:00");
  });
});

describe("1s2d input validation", () => {
  it("validates numeric modes including leading zero and rejects malformed guesses", () => {
    expect(validateGuess("0123", "easy")).toEqual({
      valid: true,
      normalizedGuess: "0123",
    });
    expect(validateGuess(" 098765 ", "hard")).toEqual({
      valid: true,
      normalizedGuess: "098765",
    });

    expect(validateGuess("", "easy")).toMatchObject({ valid: false, code: "empty" });
    expect(validateGuess("12", "easy")).toMatchObject({
      valid: false,
      code: "missing-characters",
    });
    expect(validateGuess("12345", "easy")).toMatchObject({ valid: false, code: "wrong-length" });
    expect(validateGuess("1123", "easy")).toMatchObject({
      valid: false,
      code: "repeated-characters",
    });
    expect(validateGuess("12a4", "easy")).toMatchObject({
      valid: false,
      code: "invalid-characters",
    });
  });

  it("normalizes lowercase 7-letter God Mode input and validates unique A–Z letters", () => {
    expect(normalizeGuessInput(" abcdefg ", "god")).toBe("ABCDEFG");
    expect(validateGuess("abcdefg", "god")).toEqual({
      valid: true,
      normalizedGuess: "ABCDEFG",
    });

    expect(validateGuess("aabcdef", "god")).toMatchObject({
      valid: false,
      code: "repeated-characters",
    });
    expect(validateGuess("abcde1g", "god")).toMatchObject({
      valid: false,
      code: "invalid-characters",
    });
    expect(validateGuess("abcd", "god")).toMatchObject({
      valid: false,
      code: "missing-characters",
    });
    expect(validateGuess("abcdefgh", "god")).toMatchObject({
      valid: false,
      code: "wrong-length",
    });
  });
});

describe("1s2d gameplay round state machine", () => {
  it("stores unsuccessful guesses newest-first, excludes winning guess from history, and protects secret", () => {
    let state = createInitialRoundState("easy", () => "5234");

    expect(getPublicRoundSnapshot(state).revealedSecret).toBeNull();

    // Invalid guess must not enter history or increment attempt count
    state = oneS2dRoundReducer(state, { type: "submit-guess", rawGuess: "1123" });
    expect(state.attemptCount).toBe(0);
    expect(state.historyAttempts).toHaveLength(0);
    expect(state.lastRejection).toMatch(/Repeated/i);

    // Valid unsuccessful guess #1
    state = oneS2dRoundReducer(state, { type: "submit-guess", rawGuess: "4631" });
    expect(state.attemptCount).toBe(1);
    expect(state.historyAttempts).toEqual([
      {
        attemptNumber: 1,
        guess: "4631",
        clue: { spotOn: 1, displaced: 1 },
      },
    ]);
    expect(getPublicRoundSnapshot(state).revealedSecret).toBeNull();

    // Valid unsuccessful guess #2 -> prepended so newest is first (#2, #1)
    state = oneS2dRoundReducer(state, { type: "submit-guess", rawGuess: "5231" });
    expect(state.attemptCount).toBe(2);
    expect(state.historyAttempts.map((item) => item.attemptNumber)).toEqual([2, 1]);
    expect(state.status).toBe("playing");

    // Winning guess #3 -> increments attemptCount to 3, excludes winning guess from history
    state = oneS2dRoundReducer(state, { type: "submit-guess", rawGuess: "5234" });
    expect(state.status).toBe("won");
    expect(state.attemptCount).toBe(3);
    expect(state.historyAttempts.map((item) => item.attemptNumber)).toEqual([2, 1]);
    expect(state.historyAttempts.some((item) => item.guess === "5234")).toBe(false);
    expect(getPublicRoundSnapshot(state).revealedSecret).toBe("5234");

    // Further guesses after winning are ignored
    state = oneS2dRoundReducer(state, { type: "submit-guess", rawGuess: "0123" });
    expect(state.attemptCount).toBe(3);
  });

  it("handles Reveal and requires confirmation before discarding an active round", () => {
    const mockGenerator = (difficultyId: OneS2dDifficultyId) =>
      difficultyId === "god" ? "TUVWXYZ" : "5234";

    let state = createInitialRoundState("easy", mockGenerator);

    // Changing difficulty with 0 attempts switches immediately
    state = oneS2dRoundReducer(
      state,
      { type: "request-difficulty-change", difficultyId: "medium" },
      () => "01234",
    );
    expect(state.difficultyId).toBe("medium");
    expect(state.pendingConfirmation).toBeNull();

    // Make an attempt so round has active progress
    state = oneS2dRoundReducer(state, { type: "submit-guess", rawGuess: "98765" }, () => "01234");
    expect(state.attemptCount).toBe(1);

    // Requesting difficulty change during active round requires confirmation
    state = oneS2dRoundReducer(
      state,
      { type: "request-difficulty-change", difficultyId: "god" },
      mockGenerator,
    );
    expect(state.difficultyId).toBe("medium");
    expect(state.secretCode).toBe("01234");
    expect(state.pendingConfirmation).toEqual({
      type: "change-difficulty",
      targetDifficultyId: "god",
    });

    // Canceling keeps active round intact
    state = oneS2dRoundReducer(state, { type: "cancel-pending" }, mockGenerator);
    expect(state.pendingConfirmation).toBeNull();
    expect(state.difficultyId).toBe("medium");
    expect(state.attemptCount).toBe(1);

    // Confirming executes the change and clears history
    state = oneS2dRoundReducer(
      state,
      { type: "request-difficulty-change", difficultyId: "god" },
      mockGenerator,
    );
    state = oneS2dRoundReducer(state, { type: "confirm-pending" }, mockGenerator);
    expect(state.difficultyId).toBe("god");
    expect(state.attemptCount).toBe(0);
    expect(state.historyAttempts).toHaveLength(0);
    expect(state.secretCode).toBe("TUVWXYZ");

    // Reveal exposes the 7-letter secret, adds no fake attempt, and allows immediate restart
    state = oneS2dRoundReducer(state, { type: "submit-guess", rawGuess: "abcdefg" }, mockGenerator);
    state = oneS2dRoundReducer(state, { type: "reveal-secret" }, mockGenerator);
    expect(state.status).toBe("revealed");
    expect(state.attemptCount).toBe(1);
    expect(getPublicRoundSnapshot(state).revealedSecret).toBe("TUVWXYZ");

    // Restarting from revealed state resets cleanly without confirmation
    state = oneS2dRoundReducer(state, { type: "request-new-round" }, mockGenerator);
    expect(state.status).toBe("playing");
    expect(state.attemptCount).toBe(0);
    expect(state.historyAttempts).toHaveLength(0);
  });
});
