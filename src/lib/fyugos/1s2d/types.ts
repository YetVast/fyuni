export type OneS2dDifficultyId = "easy" | "medium" | "hard" | "expert" | "god";

export type OneS2dCharacterKind = "digits" | "alphabets";

export interface OneS2dDifficultyConfig {
  id: OneS2dDifficultyId;
  levelLabel: string;
  name: string;
  optionLabel: string;
  length: number;
  characterKind: OneS2dCharacterKind;
  charset: string;
  description: string;
  isGodMode: boolean;
}

export interface DecodeClue {
  spotOn: number;
  displaced: number;
}

export interface DecodingAttempt {
  attemptNumber: number;
  guess: string;
  clue: DecodeClue;
}

export type GuessValidationErrorCode =
  "empty" | "invalid-characters" | "missing-characters" | "wrong-length" | "repeated-characters";

export type GuessValidationResult =
  | {
      valid: true;
      normalizedGuess: string;
    }
  | {
      valid: false;
      code: GuessValidationErrorCode;
      normalizedInput: string;
      message: string;
    };

export type OneS2dRoundStatus = "playing" | "won" | "revealed";

export type OneS2dPendingConfirmation =
  { type: "new-round" } | { type: "change-difficulty"; targetDifficultyId: OneS2dDifficultyId };

export interface OneS2dPublicSnapshot {
  difficulty: OneS2dDifficultyConfig;
  attempts: readonly DecodingAttempt[];
  attemptCount: number;
  status: OneS2dRoundStatus;
  revealedSecret: string | null;
  pendingConfirmation: OneS2dPendingConfirmation | null;
  lastRejection: string | null;
}
