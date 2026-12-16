"use client";

import { Dialog } from "@base-ui/react/dialog";
import { ExternalLink, Loader2, LogIn, LogOut, Menu, ShieldCheck, X } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { usePlayerAuth } from "@/components/auth/PlayerAuthProvider";
import { FyuniMark } from "@/components/brand/FyuniMark";
import { useIzuzuSession } from "@/components/guest/useIzuzuSession";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface NavItem {
  label: string;
  href: string;
}

export interface MobileNavProps {
  items: readonly NavItem[];
}

export function MobileNav({ items }: MobileNavProps) {
  const [open, setOpen] = React.useState(false);
  const { authMode, fyudee, isSigningOut, signIn, signOut, enterAsIzuzu } = usePlayerAuth();
  const { session: izuzuSession } = useIzuzuSession();

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        aria-label="Open navigation menu"
        className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius)] border border-border bg-transparent text-foreground transition-colors duration-200 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:hidden"
      >
        <Menu className="h-5 w-5" aria-hidden="true" />
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-foreground/20 backdrop-blur-[1px] transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Popup className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xs flex-col border-l border-border bg-background p-6 text-foreground shadow-lg transition-transform duration-200 data-[ending-style]:translate-x-full data-[starting-style]:translate-x-full">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div className="flex items-center gap-2.5">
              <FyuniMark className="h-7 w-7" />
              <Dialog.Title className="text-base font-semibold tracking-tight">FYUni</Dialog.Title>
            </div>
            <Dialog.Close
              aria-label="Close navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius)] border border-border text-foreground transition-colors duration-200 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Dialog.Close>
          </div>

          <nav aria-label="Mobile navigation" className="mt-6 flex flex-col gap-1">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex min-h-11 items-center rounded-[var(--radius)] px-3 text-sm font-medium text-foreground transition-colors duration-200 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="mt-auto border-t border-border pt-4">
            {authMode === "authenticated" && fyudee ? (
              <div className="space-y-3 rounded-[var(--radius)] border border-brand-border bg-secondary/50 p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      <span className="truncate">{fyudee.displayName || "Fyudee"}</span>
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                      {fyudee.yvUserId}
                    </p>
                  </div>
                  <Badge tone="primary">Fyudee</Badge>
                </div>

                <a
                  href="https://auth.yetvast.com/account"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-9 w-full items-center justify-between rounded-[var(--radius)] border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
                    setOpen(false);
                  }}
                  className="w-full justify-center"
                >
                  {isSigningOut ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{isSigningOut ? "Signing out..." : "Sign out"}</span>
                </Button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  No login needed, just go and have fun.
                </p>

                {authMode === "loading" ? (
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>Checking player session...</span>
                  </p>
                ) : (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setOpen(false);
                      signIn();
                    }}
                    className="w-full justify-center"
                  >
                    <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sign in</span>
                  </Button>
                )}

                <Button
                  type="button"
                  variant="accent"
                  size="sm"
                  onClick={() => {
                    enterAsIzuzu();
                    setOpen(false);
                  }}
                  className="w-full justify-center"
                >
                  <span aria-hidden="true">👻</span>
                  <span>{izuzuSession ? "Continue as izuzu" : "Go as izuzu"}</span>
                </Button>
              </div>
            )}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
