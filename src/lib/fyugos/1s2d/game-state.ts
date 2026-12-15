import { getDifficultyConfig } from "@/lib/fyugos/1s2d/config";
import {
  generateSecretCode,
  isWinningClue,
  scoreGuess,
  validateGuess,
} from "@/lib/fyugos/1s2d/engine";
import type {
  DecodingAttempt,
  OneS2dDifficultyId,
  OneS2dPendingConfirmation,
  OneS2dPublicSnapshot,
  OneS2dRoundStatus,
} from "@/lib/fyugos/1s2d/types";

export interface OneS2dRoundState {
  difficultyId: OneS2dDifficultyId;
  secretCode: string;
  attempts: readonly DecodingAttempt[];
  status: OneS2dRoundStatus;
  pendingConfirmation: OneS2dPendingConfirmation | null;
  lastRejection: string | null;
}

export type OneS2dCodeGenerator = (difficultyId: OneS2dDifficultyId) => string;

export type OneS2dRoundAction =
  | { type: "submit-guess"; rawGuess: string }
  | { type: "request-difficulty-change"; difficultyId: OneS2dDifficultyId }
  | { type: "request-new-round" }
  | { type: "reveal-secret" }
  | { type: "confirm-pending" }
  | { type: "cancel-pending" };

/**
 * Creates a fresh 1s2d round state with an encapsulated secret code.
 */
export function createInitialRoundState(
  difficultyId: OneS2dDifficultyId = "easy",
  codeGenerator: OneS2dCodeGenerator = generateSecretCode,
): OneS2dRoundState {
  return {
    difficultyId,
    secretCode: codeGenerator(difficultyId),
    attempts: [],
    status: "playing",
    pendingConfirmation: null,
    lastRejection: null,
  };
}

/**
 * Projects internal round state into a UI-safe snapshot.
 * Keeps the secret code strictly inaccessible until the player wins or explicitly reveals the round.
 */
export function getPublicRoundSnapshot(state: OneS2dRoundState): OneS2dPublicSnapshot {
  return {
    difficulty: getDifficultyConfig(state.difficultyId),
    attempts: state.attempts,
    attemptCount: state.attempts.length,
    status: state.status,
    revealedSecret: state.status === "won" || state.status === "revealed" ? state.secretCode : null,
    pendingConfirmation: state.pendingConfirmation,
    lastRejection: state.lastRejection,
  };
}

function hasActiveProgress(state: OneS2dRoundState): boolean {
  return state.status === "playing" && state.attempts.length > 0;
}

/**
 * Pure state transition handler for 1s2d gameplay rounds.
 */
export function oneS2dRoundReducer(
  state: OneS2dRoundState,
  action: OneS2dRoundAction,
  codeGenerator: OneS2dCodeGenerator = generateSecretCode,
): OneS2dRoundState {
  switch (action.type) {
    case "submit-guess": {
      if (state.status !== "playing") {
        return state;
      }

      const validation = validateGuess(action.rawGuess, state.difficultyId);
      if (!validation.valid) {
        return {
          ...state,
          lastRejection: validation.message,
        };
      }

      const config = getDifficultyConfig(state.difficultyId);
      const clue = scoreGuess(state.secretCode, validation.normalizedGuess);
      const nextAttempt: DecodingAttempt = {
        attemptNumber: state.attempts.length + 1,
        guess: validation.normalizedGuess,
        clue,
      };
      const won = isWinningClue(clue, config.length);

      return {
        ...state,
        attempts: [...state.attempts, nextAttempt],
        status: won ? "won" : "playing",
        pendingConfirmation: null,
        lastRejection: null,
      };
    }

    case "request-difficulty-change": {
      if (action.difficultyId === state.difficultyId) {
        return state.pendingConfirmation ? { ...state, pendingConfirmation: null } : state;
      }

      if (hasActiveProgress(state)) {
        return {
          ...state,
          pendingConfirmation: {
            type: "change-difficulty",
            targetDifficultyId: action.difficultyId,
          },
        };
      }

      return createInitialRoundState(action.difficultyId, codeGenerator);
    }

    case "request-new-round": {
      if (hasActiveProgress(state)) {
        return {
          ...state,
          pendingConfirmation: { type: "new-round" },
        };
      }

      return createInitialRoundState(state.difficultyId, codeGenerator);
    }

    case "reveal-secret": {
      if (state.status !== "playing") {
        return state;
      }

      return {
        ...state,
        status: "revealed",
        pendingConfirmation: null,
        lastRejection: null,
      };
    }

    case "confirm-pending": {
      if (!state.pendingConfirmation) {
        return state;
      }

      const nextDifficulty =
        state.pendingConfirmation.type === "change-difficulty"
          ? state.pendingConfirmation.targetDifficultyId
          : state.difficultyId;

      return createInitialRoundState(nextDifficulty, codeGenerator);
    }

    case "cancel-pending": {
      if (!state.pendingConfirmation) {
        return state;
      }

      return {
        ...state,
        pendingConfirmation: null,
      };
    }
  }
}
