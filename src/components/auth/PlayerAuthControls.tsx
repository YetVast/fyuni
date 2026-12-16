"use client";

import { Popover } from "@base-ui/react/popover";
import {
  ArrowRight,
  ChevronDown,
  ExternalLink,
  Loader2,
  LogIn,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { usePlayerAuth } from "@/components/auth/PlayerAuthProvider";
import { GoIzuzuButton } from "@/components/guest/GoIzuzuButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const DEFAULT_YETVAST_ACCOUNT_URL = "https://auth.yetvast.com/account";

/**
 * Header player identity control supporting:
 * - Loading indicator while checking session (without blocking izuzu guest play)
 * - Go as izuzu guest entry + Sign in CTA for unauthenticated visitors
 * - Verified Fyudee identity popover with account navigation and Sign out
 */
export function PlayerAuthControls() {
  const { authMode, fyudee, isSigningOut, signIn, signOut } = usePlayerAuth();
  const [accountMenuOpen, setAccountMenuOpen] = React.useState(false);

  if (authMode === "authenticated" && fyudee) {
    const displayLabel = fyudee.displayName?.trim() || "Fyudee";

    return (
      <Popover.Root open={accountMenuOpen} onOpenChange={setAccountMenuOpen}>
        <Popover.Trigger
          aria-label={`Fyudee account: ${displayLabel}`}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[var(--radius)] border border-brand-border bg-secondary px-2.5 text-xs font-medium text-secondary-foreground transition-colors duration-200 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:px-3"
        >
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
          <span className="max-w-28 truncate">{displayLabel}</span>
          <Badge tone="accent" className="hidden px-1.5 py-0 text-[10px] sm:inline-flex">
            Fyudee
          </Badge>
          <ChevronDown className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
        </Popover.Trigger>

        <Popover.Portal>
          <Popover.Positioner side="bottom" align="end" sideOffset={8} className="z-50">
            <Popover.Popup className="w-72 rounded-[var(--radius)] border border-brand-border bg-popover p-4 text-popover-foreground shadow-lg">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Popover.Title className="truncate text-sm font-semibold text-foreground">
                      {displayLabel}
                    </Popover.Title>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                      {fyudee.yvUserId}
                    </p>
                  </div>
                  <Badge tone="primary" className="shrink-0">
                    Fyudee
                  </Badge>
                </div>

                <div className="rounded-[var(--radius)] border border-border bg-muted/50 px-2.5 py-2 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">Yet Vast Auth</span>
                  {" · "}
                  <span className="capitalize">{fyudee.provider}</span>
                  {" verified"}
                </div>

                <div className="flex flex-col gap-1.5">
                  <Link
                    href="/fyugos"
                    onClick={() => setAccountMenuOpen(false)}
                    className="inline-flex h-8 w-full items-center justify-between rounded-[var(--radius)] border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <span>Explore Fyugos</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>

                  <a
                    href={DEFAULT_YETVAST_ACCOUNT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setAccountMenuOpen(false)}
                    className="inline-flex h-8 w-full items-center justify-between rounded-[var(--radius)] border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <span>Yet Vast Account</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isSigningOut}
                    onClick={async () => {
                      await signOut();
                      setAccountMenuOpen(false);
                    }}
                    className="mt-1 w-full justify-center"
                  >
                    {isSigningOut ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{isSigningOut ? "Signing out..." : "Sign out"}</span>
                  </Button>
                </div>
              </div>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    );
  }

  if (authMode === "loading") {
    return (
      <div className="flex items-center gap-2">
        <GoIzuzuButton />
        <span
          role="status"
          aria-live="polite"
          aria-label="Checking authentication status"
          className="inline-flex h-10 items-center gap-1.5 rounded-[var(--radius)] border border-border bg-muted/60 px-2.5 text-xs font-medium text-muted-foreground"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          <span className="hidden sm:inline">Checking...</span>
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <GoIzuzuButton />
      <Button
        type="button"
        variant="primary"
        size="sm"
        onClick={() => signIn()}
        className="h-10 px-2.5 text-xs sm:px-3"
      >
        <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Sign in</span>
      </Button>
    </div>
  );
}
