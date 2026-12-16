import { cn } from "@/lib/utils";

export interface PigTailMarkProps {
  className?: string;
  label?: string;
}

/**
 * Curled pig-tail icon used exclusively as Pandhidoku tail markers and tail-mode indicator.
 * Features a dark contrast outline around soft pink curl strokes so it stays legible across all 11 region colors.
 */
export function PigTailMark({ className, label }: PigTailMarkProps) {
  const isDecorative = !label;

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      role={isDecorative ? undefined : "img"}
      aria-hidden={isDecorative ? true : undefined}
      aria-label={label}
      className={cn("select-none", className)}
    >
      {/* Outer high-contrast stroke for legibility against Pink, Red, Yellow, White, and Black cells */}
      <path
        d="M6.5 22.5C11.2 22.8 14.5 20.4 15.8 17C17.2 13.4 15.5 9.8 12.6 10C10.1 10.2 9.4 13.2 11.4 14.8C13.6 16.6 18.2 16 21.2 13C23.2 11 24.5 8.8 25.5 7.5"
        stroke="#500724"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Soft pink curled tail stroke */}
      <path
        d="M6.5 22.5C11.2 22.8 14.5 20.4 15.8 17C17.2 13.4 15.5 9.8 12.6 10C10.1 10.2 9.4 13.2 11.4 14.8C13.6 16.6 18.2 16 21.2 13C23.2 11 24.5 8.8 25.5 7.5"
        stroke="#F9A8D4"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Highlight tip */}
      <circle cx="25.5" cy="7.5" r="1.4" fill="#FDF2F8" stroke="#500724" strokeWidth="1" />
    </svg>
  );
}
