import { cn } from "@/lib/utils";

export interface FyuniMarkProps {
  className?: string;
}

/**
 * Geometric FYUni platform emblem built with canonical YVS Indigo-Violet and Yellow tokens.
 */
export function FyuniMark({ className }: FyuniMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("h-8 w-8 shrink-0", className)}
    >
      <rect width="32" height="32" rx="6" className="fill-yetvast-indigo" />
      <path
        d="M9.5 8.5H20.5M9.5 8.5V23.5M9.5 15.5H16.5"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <path d="M19 14.5L24.5 18L19 21.5V14.5Z" className="fill-yetvast-yellow" />
    </svg>
  );
}
