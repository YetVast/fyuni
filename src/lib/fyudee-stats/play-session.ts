import "server-only";

import { signHs256Jwt, verifyHs256Jwt, type SignedJwtPayload } from "@yetvast/auth/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getFyuniSigningSecret } from "@/lib/auth/session";
import { PlayableFyugoIdSchema, type PlayableFyugoId } from "@/types/fyudee-stats";

const PLAY_TOKEN_ISSUER = "fyuni";
const PLAY_TOKEN_AUDIENCE = "fyuni-play-session";
export const PLAY_SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours

const PlayTokenPayloadSchema = z.object({
  iss: z.literal(PLAY_TOKEN_ISSUER),
  aud: z.literal(PLAY_TOKEN_AUDIENCE),
  sub: z.string().min(1),
  jti: z.string().min(1),
  iat: z.number().int().positive(),
  exp: z.number().int().positive(),
  fyugoId: PlayableFyugoIdSchema,
  startedAt: z.string().datetime(),
});

export interface PlaySessionTokenPayload extends SignedJwtPayload {
  iss: typeof PLAY_TOKEN_ISSUER;
  aud: typeof PLAY_TOKEN_AUDIENCE;
  fyugoId: PlayableFyugoId;
  startedAt: string;
}

export interface IssuedPlaySession {
  playId: string;
  playToken: string;
  startedAt: string;
  fyugoId: PlayableFyugoId;
}

/**
 * Establishes a unique server-generated playId bound to the authenticated Fyudee
 * and target Fyugo, signed into an opaque HS256 play token.
 */
export function issuePlaySession(input: {
  fyudeeId: string;
  fyugoId: PlayableFyugoId;
  nowMs?: number;
}): IssuedPlaySession {
  const secret = getFyuniSigningSecret();
  const nowMs = input.nowMs ?? Date.now();
  const nowSeconds = Math.floor(nowMs / 1000);
  const playId = randomUUID();
  const startedAt = new Date(nowMs).toISOString();

  const payload: PlaySessionTokenPayload = {
    iss: PLAY_TOKEN_ISSUER,
    aud: PLAY_TOKEN_AUDIENCE,
    sub: input.fyudeeId,
    jti: playId,
    iat: nowSeconds,
    exp: nowSeconds + PLAY_SESSION_TTL_SECONDS,
    fyugoId: input.fyugoId,
    startedAt,
  };

  const playToken = signHs256Jwt(payload, secret);

  return {
    playId,
    playToken,
    startedAt,
    fyugoId: input.fyugoId,
  };
}

export type VerifyPlayTokenResult =
  | {
      ok: true;
      playId: string;
      fyudeeId: string;
      fyugoId: PlayableFyugoId;
      startedAt: string;
    }
  | {
      ok: false;
      reason: string;
    };

/**
 * Verifies that a playToken was issued by FYUni for the exact authenticated Fyudee
 * and exact Fyugo being submitted.
 */
export function verifyPlaySessionToken(
  token: string,
  expectedFyudeeId: string,
  expectedFyugoId: PlayableFyugoId,
  nowSeconds?: number,
): VerifyPlayTokenResult {
  if (!token || typeof token !== "string") {
    return { ok: false, reason: "Missing play session token." };
  }

  let secret: string;
  try {
    secret = getFyuniSigningSecret();
  } catch {
    return { ok: false, reason: "Play session verification is unavailable." };
  }

  try {
    const raw = verifyHs256Jwt<PlaySessionTokenPayload>(token, secret, {
      expectedIssuer: PLAY_TOKEN_ISSUER,
      expectedAudience: PLAY_TOKEN_AUDIENCE,
      ...(nowSeconds !== undefined ? { nowSeconds } : {}),
    });

    const parsed = PlayTokenPayloadSchema.safeParse(raw);
    if (!parsed.success) {
      return { ok: false, reason: "Malformed play session token." };
    }

    if (parsed.data.sub !== expectedFyudeeId) {
      return { ok: false, reason: "Play session does not belong to the authenticated Fyudee." };
    }

    if (parsed.data.fyugoId !== expectedFyugoId) {
      return { ok: false, reason: "Play session does not match the requested Fyugo." };
    }

    return {
      ok: true,
      playId: parsed.data.jti,
      fyudeeId: parsed.data.sub,
      fyugoId: parsed.data.fyugoId,
      startedAt: parsed.data.startedAt,
    };
  } catch {
    return { ok: false, reason: "Invalid or expired play session token." };
  }
}
