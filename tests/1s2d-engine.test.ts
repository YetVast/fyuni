import { describe, expect, it } from "vitest";
import { ONES2D_DIFFICULTIES } from "@/lib/fyugos/1s2d/config";
import {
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
  it("generates unique codes with exact lengths and character sets across all difficulties", () => {
    const expectedSpecs: Array<{ id: OneS2dDifficultyId; length: number; pattern: RegExp }> = [
      { id: "easy", length: 4, pattern: /^[0-9]{4}$/ },
      { id: "medium", length: 5, pattern: /^[0-9]{5}$/ },
      { id: "hard", length: 6, pattern: /^[0-9]{6}$/ },
      { id: "expert", length: 7, pattern: /^[0-9]{7}$/ },
      { id: "god", length: 4, pattern: /^[A-Z]{4}$/ },
    ];

    expect(ONES2D_DIFFICULTIES).toHaveLength(5);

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
    // Selecting index 0 on every Fisher-Yates step yields "0123" directly from "0123456789".
    const leadingZeroCode = generateSecretCode("easy", () => 0);
    expect(leadingZeroCode).toBe("0123");
    expect(leadingZeroCode.startsWith("0")).toBe(true);
  });
});

describe("1s2d S/D scoring", () => {
  it("calculates exact, displaced, zero, mixed, and winning clues without double-counting", () => {
    // Canonical example from specification: 5234 vs 4631 -> 1S 1D
    expect(scoreGuess("5234", "4631")).toEqual({ spotOn: 1, displaced: 1 });
    expect(scoreGuess("5234", "5231")).toEqual({ spotOn: 3, displaced: 0 });
    expect(scoreGuess("5234", "5234")).toEqual({ spotOn: 4, displaced: 0 });
    expect(scoreGuess("5234", "1678")).toEqual({ spotOn: 0, displaced: 0 });
    expect(scoreGuess("5234", "4325")).toEqual({ spotOn: 0, displaced: 4 });

    // Leading zero and longer difficulties (5, 6, 7 digits)
    expect(scoreGuess("01234", "02156")).toEqual({ spotOn: 1, displaced: 2 });
    expect(scoreGuess("012345", "543210")).toEqual({ spotOn: 0, displaced: 6 });
    expect(scoreGuess("0123456", "0126549")).toEqual({ spotOn: 3, displaced: 3 });

    // God Mode uppercase alphabet scoring
    expect(scoreGuess("WXYZ", "WYXA")).toEqual({ spotOn: 1, displaced: 2 });
    expect(scoreGuess("ABCD", "ABCD")).toEqual({ spotOn: 4, displaced: 0 });

    expect(isWinningClue({ spotOn: 4, displaced: 0 }, 4)).toBe(true);
    expect(isWinningClue({ spotOn: 3, displaced: 1 }, 4)).toBe(false);
    expect(isWinningClue({ spotOn: 7, displaced: 0 }, 7)).toBe(true);
  });
});

describe("1s2d input validation", () => {
  it("validates numeric modes including leading zero and rejects malformed guesses", () => {
    expect(validateGuess("0123", "easy")).toEqual({
      valid: true,
      normalizedGuess: "0123",
    });
    expect(validateGuess(" 0987654 ", "expert")).toEqual({
      valid: true,
      normalizedGuess: "0987654",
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

  it("normalizes lowercase God Mode input and validates unique A–Z letters", () => {
    expect(normalizeGuessInput(" abcd ", "god")).toBe("ABCD");
    expect(validateGuess("abcd", "god")).toEqual({
      valid: true,
      normalizedGuess: "ABCD",
    });

    expect(validateGuess("aabc", "god")).toMatchObject({
      valid: false,
      code: "repeated-characters",
    });
    expect(validateGuess("ab1d", "god")).toMatchObject({
      valid: false,
      code: "invalid-characters",
    });
    expect(validateGuess("abc", "god")).toMatchObject({
      valid: false,
      code: "missing-characters",
    });
    expect(validateGuess("abcde", "god")).toMatchObject({
      valid: false,
      code: "wrong-length",
    });
  });
});

describe("1s2d gameplay round state machine", () => {
  it("tracks valid chronological guesses, ignores invalid guesses, and protects secret until win", () => {
    let state = createInitialRoundState("easy", () => "5234");

    expect(getPublicRoundSnapshot(state).revealedSecret).toBeNull();

    // Invalid guess must not enter trail or increment attempt count
    state = oneS2dRoundReducer(state, { type: "submit-guess", rawGuess: "1123" });
    expect(state.attempts).toHaveLength(0);
    expect(state.lastRejection).toMatch(/Repeated/i);

    // Valid guess #1
    state = oneS2dRoundReducer(state, { type: "submit-guess", rawGuess: "4631" });
    expect(state.attempts).toHaveLength(1);
    expect(state.attempts[0]).toEqual({
      attemptNumber: 1,
      guess: "4631",
      clue: { spotOn: 1, displaced: 1 },
    });
    expect(getPublicRoundSnapshot(state).revealedSecret).toBeNull();

    // Valid guess #2
    state = oneS2dRoundReducer(state, { type: "submit-guess", rawGuess: "5231" });
    expect(state.attempts.map((item) => item.attemptNumber)).toEqual([1, 2]);
    expect(state.status).toBe("playing");

    // Winning guess #3
    state = oneS2dRoundReducer(state, { type: "submit-guess", rawGuess: "5234" });
    expect(state.status).toBe("won");
    expect(state.attempts).toHaveLength(3);
    expect(getPublicRoundSnapshot(state).revealedSecret).toBe("5234");

    // Further guesses after winning are ignored
    state = oneS2dRoundReducer(state, { type: "submit-guess", rawGuess: "0123" });
    expect(state.attempts).toHaveLength(3);
  });

  it("requires confirmation before discarding an active round on reset or difficulty change", () => {
    const mockGenerator = (difficultyId: OneS2dDifficultyId) =>
      difficultyId === "god" ? "WXYZ" : "5234";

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
    expect(state.attempts).toHaveLength(1);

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
    expect(state.attempts).toHaveLength(1);

    // Confirming executes the change and clears trail
    state = oneS2dRoundReducer(
      state,
      { type: "request-difficulty-change", difficultyId: "god" },
      mockGenerator,
    );
    state = oneS2dRoundReducer(state, { type: "confirm-pending" }, mockGenerator);
    expect(state.difficultyId).toBe("god");
    expect(state.attempts).toHaveLength(0);
    expect(state.secretCode).toBe("WXYZ");

    // Requesting New Round during active progress also asks confirmation
    state = oneS2dRoundReducer(state, { type: "submit-guess", rawGuess: "abcd" }, mockGenerator);
    state = oneS2dRoundReducer(state, { type: "request-new-round" }, mockGenerator);
    expect(state.pendingConfirmation).toEqual({ type: "new-round" });
    state = oneS2dRoundReducer(state, { type: "confirm-pending" }, mockGenerator);
    expect(state.attempts).toHaveLength(0);
    expect(state.status).toBe("playing");

    // Reveal exposes the secret, locks guesses, and allows immediate restart
    state = oneS2dRoundReducer(state, { type: "submit-guess", rawGuess: "abcd" }, mockGenerator);
    state = oneS2dRoundReducer(state, { type: "reveal-secret" }, mockGenerator);
    expect(state.status).toBe("revealed");
    expect(getPublicRoundSnapshot(state).revealedSecret).toBe("WXYZ");

    // Further guesses after reveal are ignored
    state = oneS2dRoundReducer(state, { type: "submit-guess", rawGuess: "wxyz" }, mockGenerator);
    expect(state.attempts).toHaveLength(1);

    // Restarting from revealed state starts fresh without confirmation
    state = oneS2dRoundReducer(state, { type: "request-new-round" }, mockGenerator);
    expect(state.status).toBe("playing");
    expect(state.attempts).toHaveLength(0);
  });
});
