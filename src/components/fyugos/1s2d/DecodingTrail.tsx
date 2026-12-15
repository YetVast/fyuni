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

  return (
    <section aria-labelledby="decoding-trail-heading" className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2
            id="decoding-trail-heading"
            className="text-sm font-semibold tracking-tight text-foreground"
          >
            Decoding Trail
          </h2>
          <p className="text-xs text-muted-foreground">
            Chronological log of valid guesses with Spot-on (S) and Displaced (D) clues.
          </p>
        </div>
        <span className="font-mono text-xs text-muted-foreground" aria-live="polite">
          {attempts.length} {attempts.length === 1 ? "attempt" : "attempts"}
        </span>
      </div>

      {attempts.length === 0 ? (
        <div className="rounded-[var(--radius)] border border-dashed border-border bg-muted/25 px-4 py-8 text-center">
          <p className="text-sm font-medium text-foreground">No guesses decoded yet.</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Submit your first unique code above to reveal S and D feedback.
          </p>
        </div>
      ) : (
        <ol
          aria-label="Decoding trail attempts"
          className="max-h-96 space-y-2 overflow-y-auto pr-1"
        >
          {attempts.map((attempt, index) => {
            const isLatest = index === attempts.length - 1;
            return (
              <li
                key={attempt.attemptNumber}
                ref={isLatest ? trailEndRef : undefined}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius)] border border-border bg-card px-3.5 py-2.5"
              >
                <div className="flex items-center gap-3">
                  <span className="inline-flex min-w-8 items-center justify-center rounded-[var(--radius)] border border-border bg-muted px-2 py-1 font-mono text-xs font-medium text-muted-foreground">
                    #{attempt.attemptNumber}
                  </span>

                  <div
                    className="flex flex-wrap items-center gap-1.5"
                    aria-label={`Guess ${attempt.guess}`}
                  >
                    {Array.from(attempt.guess).map((char, charIndex) => (
                      <span
                        key={`${attempt.attemptNumber}-${charIndex}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius)] border border-border bg-background font-mono text-sm font-semibold text-foreground"
                      >
                        {char}
                      </span>
                    ))}
                  </div>
                </div>

                <div
                  className="flex items-center gap-2"
                  aria-label={`${attempt.clue.spotOn} Spot-on, ${attempt.clue.displaced} Displaced`}
                >
                  <Badge tone="success" className="font-mono text-xs font-semibold">
                    {attempt.clue.spotOn} S
                  </Badge>
                  <Badge tone="warning" className="font-mono text-xs font-semibold">
                    {attempt.clue.displaced} D
                  </Badge>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
