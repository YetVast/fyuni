import { cn } from "@/lib/utils";
import type { PlayerMark } from "@/lib/fyugos/ultimate-tic-tac-toe/types";

export interface MarkGlyphProps {
  mark: PlayerMark;
  className?: string;
}

/**
 * Distinct geometric X and O glyphs aligned with FYUni's light/dark palette tokens.
 */
export function MarkGlyph({ mark, className }: MarkGlyphProps) {
  if (mark === "X") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className={cn("text-primary", className)}
      >
        <path
          d="M5.5 5.5L18.5 18.5M18.5 5.5L5.5 18.5"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn("text-sky-600 dark:text-sky-400", className)}
    >
      <circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="2.8" />
    </svg>
  );
}
