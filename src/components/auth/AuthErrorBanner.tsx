"use client";

import { AlertCircle, X } from "lucide-react";
import { usePlayerAuth } from "@/components/auth/PlayerAuthProvider";
import { Button } from "@/components/ui/button";

/**
 * Dismissible authentication error banner displayed when an OAuth or session action fails.
 * Never blocks navigation or izuzu guest gameplay.
 */
export function AuthErrorBanner() {
  const { authMode, authError, dismissAuthError, enterAsIzuzu, signIn } = usePlayerAuth();

  if (!authError) {
    return null;
  }

  return (
    <div
      role="alert"
      className="border-b border-destructive/40 bg-destructive/10 px-4 py-3 text-foreground sm:px-8"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-xs sm:text-sm">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="font-medium text-foreground">{authError}</p>
            <p className="text-xs text-muted-foreground">No login needed, just go and have fun.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {authMode !== "authenticated" ? (
            <>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  enterAsIzuzu();
                  dismissAuthError();
                }}
              >
                <span aria-hidden="true">👻</span>
                <span>Go as izuzu</span>
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => signIn()}>
                <span>Try Sign in</span>
              </Button>
            </>
          ) : null}
          <button
            type="button"
            onClick={dismissAuthError}
            aria-label="Dismiss authentication notice"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius)] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
