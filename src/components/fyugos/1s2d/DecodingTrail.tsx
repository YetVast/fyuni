"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import type { DecodingAttempt } from "@/lib/fyugos/1s2d/types";

export interface DecodingTrailProps {
  attempts: readonly DecodingAttempt[];
}

export function DecodingTrail({ attempts }: DecodingTrailProps) {
  const trailEndRef = React.useRef<HTMLLIElement | null>(null);

  React.useEffect(() => {
    if (attempts.length > 0 && typeof trailEndRef.current?.scrollIntoView === "function") {
      trailEndRef.current.scrollIntoView({ block: "nearest" });
    }
  }, [attempts.length]);

  if (attempts.length === 0) {
    return null;
  }

  return (
    <section id="ones2d-attempts-history" aria-label="Attempts history" className="space-y-2 pt-2">
      <ol aria-label="Decoding trail attempts" className="space-y-2">
        {attempts.map((attempt, index) => {
          const isLatest = index === attempts.length - 1;
          return (
            <li
              key={attempt.attemptNumber}
              ref={isLatest ? trailEndRef : undefined}
              className="animate-attempt-enter flex items-center justify-between gap-2 rounded-[var(--radius)] border border-border bg-card px-3 py-2 sm:px-4"
            >
              <span className="w-8 shrink-0 font-mono text-xs font-medium text-muted-foreground">
                #{attempt.attemptNumber}
              </span>

              <div
                className="flex items-center justify-center gap-1 sm:gap-1.5"
                aria-label={`Guess ${attempt.guess}`}
              >
                {Array.from(attempt.guess).map((char, charIndex) => (
                  <span
                    key={`${attempt.attemptNumber}-${charIndex}`}
                    className="inline-flex h-8 w-7 items-center justify-center rounded-[var(--radius)] border border-border bg-background font-mono text-sm font-semibold text-foreground sm:h-9 sm:w-9"
                  >
                    {char}
                  </span>
                ))}
              </div>

              <div
                className="flex shrink-0 items-center gap-1.5"
                aria-label={`${attempt.clue.spotOn} Spot-on, ${attempt.clue.displaced} Displaced`}
              >
                <Badge tone="success" className="px-2 py-0.5 font-mono text-xs font-semibold">
                  {attempt.clue.spotOn} S
                </Badge>
                <Badge tone="warning" className="px-2 py-0.5 font-mono text-xs font-semibold">
                  {attempt.clue.displaced} D
                </Badge>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
