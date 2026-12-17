"use client";

import Link from "next/link";
import { usePlayerAuth } from "@/components/auth/PlayerAuthProvider";
import { establishIzuzuSession } from "@/lib/guest-session";
import { cn } from "@/lib/utils";

export interface GoIzuzuCardLinkProps {
  href: string;
  fyugoName: string;
  className?: string;
}

/**
 * Compact guest-entry action displayed on playable Fyugo catalogue cards for unauthenticated visitors.
 * Hidden for authenticated Fyudees so izuzu identity options never appear once signed in.
 */
export function GoIzuzuCardLink({ href, fyugoName, className }: GoIzuzuCardLinkProps) {
  const { authMode } = usePlayerAuth();

  if (authMode === "authenticated") {
    return <span className={cn("font-mono text-xs text-muted-foreground", className)}>Fyudee</span>;
  }

  return (
    <Link
      href={href}
      aria-label={`Go izuzu: ${fyugoName}`}
      onClick={() => establishIzuzuSession()}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[var(--radius)] border border-brand-border bg-secondary px-2.5 py-1 font-mono text-xs font-medium text-secondary-foreground transition-colors duration-150 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
    >
      <span aria-hidden="true">👻</span>
      <span>Go izuzu</span>
    </Link>
  );
}
