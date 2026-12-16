export type PlayerAuthMode = "loading" | "guest" | "authenticated";

export interface FyudeeIdentity {
  yvUserId: string;
  displayName: string | null;
  email: string | null;
  provider: string;
  expiresAt: string;
}

export type PlayerAuthSessionResponse =
  | {
      authenticated: true;
      playerType: "fyudee";
      user: FyudeeIdentity;
      csrfToken: string;
    }
  | {
      authenticated: false;
      playerType: "guest";
      user: null;
      error?: string;
    };

export const AUTH_ERROR_MESSAGES: Record<string, string> = {
  access_denied: "Sign-in was canceled. You can continue playing as izuzu anytime.",
  invalid_oauth_state: "Your sign-in session could not be verified. Please try again.",
  missing_code: "Authentication did not return an authorization code. Please try again.",
  expired_transaction: "Your sign-in request expired. Please start sign-in again.",
  invalid_assertion: "We could not verify your Yet Vast Auth identity assertion.",
  invalid_identity_type:
    "FYUni requires a persistent Yet Vast identity (Google sign-in) for Fyudee accounts.",
  invalid_provider: "The requested sign-in provider is not permitted for FYUni.",
  application_not_registered:
    "FYUni sign-in is pending central Yet Vast Auth registration. You can continue playing as izuzu.",
  application_pending_approval:
    "FYUni sign-in is awaiting central Yet Vast Auth approval. You can continue playing as izuzu.",
  auth_unavailable:
    "Yet Vast Auth is temporarily unavailable. You can continue playing as izuzu with no login needed.",
  sign_out_failed: "Could not complete sign-out. Please try again.",
};

export function formatAuthErrorMessage(code: string | null | undefined): string | null {
  if (!code) {
    return null;
  }
  const normalized = code.trim().toLowerCase();
  if (!normalized) {
    return null;
  }
  return (
    AUTH_ERROR_MESSAGES[normalized] ??
    "Sign-in could not be completed. You can continue playing as izuzu anytime."
  );
}
