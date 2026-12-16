"use client";

import { Popover } from "@base-ui/react/popover";
import { ArrowRight, CheckCircle2, ChevronDown } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { useIzuzuSession } from "@/components/guest/useIzuzuSession";
import { Button } from "@/components/ui/button";
import { formatShortSessionTag } from "@/lib/guest-session";
import { cn } from "@/lib/utils";

export interface GoIzuzuButtonProps {
  className?: string;
}

/**
 * Compact header guest-identity control ("Go izuzu") shared across desktop and mobile.
 * Replaces the large Instant Guest Access banner without adding login or registration.
 */
export function GoIzuzuButton({ className }: GoIzuzuButtonProps) {
  const { session, enterAsIzuzu } = useIzuzuSession();
  const [open, setOpen] = React.useState(false);

  const handleContinueAsIzuzu = () => {
    enterAsIzuzu();
    setOpen(false);
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        aria-label="Go izuzu"
        className={cn(
          "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[var(--radius)] border border-brand-border bg-secondary px-2.5 text-xs font-medium text-secondary-foreground transition-colors duration-200 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:px-3",
          className,
        )}
      >
        <span aria-hidden="true">👻</span>
        <span>Go izuzu</span>
        <ChevronDown className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Positioner side="bottom" align="end" sideOffset={8} className="z-50">
          <Popover.Popup className="w-64 rounded-[var(--radius)] border border-brand-border bg-popover p-3.5 text-popover-foreground shadow-lg">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <Popover.Title className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <span aria-hidden="true">👻</span>
                  <span>izuzu Guest</span>
                </Popover.Title>
                {session ? (
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] text-success">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    <span>#{formatShortSessionTag(session.sessionId)}</span>
                  </span>
                ) : null}
              </div>

              <p className="text-xs leading-relaxed text-muted-foreground">
                {session
                  ? "Guest session active as izuzu. No login needed—jump straight into any playable Fyugo."
                  : "Enter as izuzu for instant guest play with zero login required."}
              </p>

              <div className="flex flex-col gap-1.5 pt-1">
                <Button
                  type="button"
                  variant="accent"
                  size="sm"
                  onClick={handleContinueAsIzuzu}
                  className="w-full justify-center"
                >
                  <span>{session ? "Continue as izuzu" : "Enter as izuzu"}</span>
                </Button>

                <Link
                  href="/fyugos"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-[var(--radius)] border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span>Explore Fyugos</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
