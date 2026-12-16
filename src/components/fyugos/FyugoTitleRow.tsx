"use client";

import { Popover } from "@base-ui/react/popover";
import { Info } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

export interface FyugoTitleRowProps {
  title: string;
  subtitle: string;
  instructions: React.ReactNode;
  instructionsTitle?: string;
  className?: string;
}

/**
 * Standard Fyugo title-row layout:
 * truly centered title + subtitle across full row width, with the Info popover pinned at the far right.
 */
export function FyugoTitleRow({
  title,
  subtitle,
  instructions,
  instructionsTitle = "How to Play",
  className,
}: FyugoTitleRowProps) {
  const [open, setOpen] = React.useState(false);

  return (
    <div
      className={cn(
        "grid grid-cols-[2.25rem_minmax(0,1fr)_2.25rem] items-start gap-2 border-b border-border pb-4",
        className,
      )}
    >
      <div aria-hidden="true" className="h-9 w-9" />

      <div className="text-center">
        <h1 className="inline-block rounded-[var(--radius)] border border-yetvast-indigo px-3.5 py-1 font-mono text-2xl font-semibold tracking-tight text-yetvast-yellow sm:text-3xl">
          {title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
      </div>

      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger
          aria-label="Instructions"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center justify-self-end rounded-[var(--radius)] border border-border bg-background text-foreground transition-colors duration-150 hover:border-brand-border hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Info className="h-4 w-4" aria-hidden="true" />
        </Popover.Trigger>

        <Popover.Portal>
          <Popover.Positioner side="bottom" align="end" sideOffset={8} className="z-50">
            <Popover.Popup className="w-72 rounded-[var(--radius)] border border-brand-border bg-popover p-4 text-popover-foreground shadow-lg sm:w-80">
              <Popover.Title className="mb-2 text-xs font-semibold tracking-wider text-foreground uppercase">
                {instructionsTitle}
              </Popover.Title>
              {instructions}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
