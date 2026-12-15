"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Lock, Menu, X } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { FyuniMark } from "@/components/brand/FyuniMark";

export interface NavItem {
  label: string;
  href: string;
}

export interface MobileNavProps {
  items: readonly NavItem[];
}

export function MobileNav({ items }: MobileNavProps) {
  const [open, setOpen] = React.useState(false);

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

          <div className="mt-6 border-t border-border pt-6">
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="flex min-h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-[var(--radius)] border border-border bg-muted/70 px-4 text-sm font-medium text-muted-foreground opacity-85"
            >
              <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Fyudee Accounts · V2</span>
            </button>
            <p className="mt-2 text-center text-xs text-muted-foreground">
              Player identity and Yet Vast Auth sign-in are planned for V2.
            </p>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
