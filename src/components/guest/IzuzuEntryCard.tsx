"use client";

import { ArrowRight, Ghost } from "lucide-react";
import { useRouter } from "next/navigation";
import { useIzuzuSession } from "@/components/guest/useIzuzuSession";
import { Button } from "@/components/ui/button";
import { PLATFORM_COPY } from "@/data/platform";
import { cn } from "@/lib/utils";

export interface IzuzuEntryCardProps {
  targetHref?: string;
  compact?: boolean;
  onEnter?: () => void;
  className?: string;
}

/**
 * Friendly guest-entry banner for izuzu.
 * Intentionally avoids authentication-form patterns while offering one-click entry.
 */
export function IzuzuEntryCard({
  targetHref = "/fyugos/1s2d",
  compact = false,
  onEnter,
  className,
}: IzuzuEntryCardProps) {
  const router = useRouter();
  const { enterAsIzuzu } = useIzuzuSession();

  const handleEnterAsIzuzu = () => {
    enterAsIzuzu();
    onEnter?.();
    router.push(targetHref);
  };

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-[var(--radius)] border border-brand-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between",
        compact && "p-3.5",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius)] border border-brand-border bg-accent text-accent-foreground"
          aria-hidden="true"
        >
          <Ghost className="h-5 w-5" />
        </div>
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5">
            <span aria-hidden="true" className="text-base leading-none">
              👻
            </span>
            <p className="text-sm font-semibold text-foreground">Instant Guest Access</p>
          </div>
          <p className="text-xs text-muted-foreground">{PLATFORM_COPY.guestEntry.caption}</p>
        </div>
      </div>

      <Button
        type="button"
        variant="accent"
        size={compact ? "sm" : "md"}
        onClick={handleEnterAsIzuzu}
        className="w-full shrink-0 sm:w-auto"
      >
        <span aria-hidden="true">👻</span>
        <span>{PLATFORM_COPY.guestEntry.cta}</span>
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Button>
    </div>
  );
}
