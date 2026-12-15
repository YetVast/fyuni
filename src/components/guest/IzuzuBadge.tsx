"use client";

import { formatShortSessionTag } from "@/lib/guest-session";
import { useIzuzuSession } from "@/components/guest/useIzuzuSession";
import { cn } from "@/lib/utils";

export interface IzuzuBadgeProps {
  autoEstablish?: boolean;
  showSessionTag?: boolean;
  className?: string;
}

/**
 * Lightweight guest player badge identifying the active browser session as izuzu.
 */
export function IzuzuBadge({
  autoEstablish = false,
  showSessionTag = true,
  className,
}: IzuzuBadgeProps) {
  const { session } = useIzuzuSession({ autoEstablish });

  return (
    <span
      title={
        session
          ? `Guest session active as izuzu (${formatShortSessionTag(session.sessionId)}) — session-only`
          : "Guest player identity — no login required"
      }
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[var(--radius)] border border-brand-border bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground",
        className,
      )}
    >
      <span aria-hidden="true">👻</span>
      <span>izuzu</span>
      {showSessionTag && session ? (
        <span className="font-mono text-[10px] opacity-75">
          #{formatShortSessionTag(session.sessionId)}
        </span>
      ) : null}
    </span>
  );
}
