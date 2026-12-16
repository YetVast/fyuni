import { cn } from "@/lib/utils";

export type PigMascotMood = "default" | "celebrate" | "peek";

export interface PigMascotProps {
  mood?: PigMascotMood;
  className?: string;
  label?: string;
}

/**
 * Pandhidoku pink pig mascot illustration — used consistently across puzzle cells,
 * introduction, empty/feedback states, and completion celebrations.
 */
export function PigMascot({ mood = "default", className, label }: PigMascotProps) {
  const isDecorative = !label;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      role={isDecorative ? undefined : "img"}
      aria-hidden={isDecorative ? true : undefined}
      aria-label={label}
      className={cn("drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] select-none", className)}
    >
      {/* Left & right rounded ears */}
      <ellipse
        cx="16.5"
        cy="18.5"
        rx="7.5"
        ry="9"
        transform="rotate(-24 16.5 18.5)"
        fill="#F472B6"
        stroke="#1A0512"
        strokeWidth="2.8"
      />
      <ellipse
        cx="16.8"
        cy="19.2"
        rx="3.8"
        ry="5"
        transform="rotate(-24 16.8 19.2)"
        fill="#FBCFE8"
      />

      <ellipse
        cx="47.5"
        cy="18.5"
        rx="7.5"
        ry="9"
        transform="rotate(24 47.5 18.5)"
        fill="#F472B6"
        stroke="#1A0512"
        strokeWidth="2.8"
      />
      <ellipse
        cx="47.2"
        cy="19.2"
        rx="3.8"
        ry="5"
        transform="rotate(24 47.2 19.2)"
        fill="#FBCFE8"
      />

      {/* Round pink pig face */}
      <circle cx="32" cy="35" r="22" fill="#F9A8D4" stroke="#1A0512" strokeWidth="3" />

      {/* Subtle soft top highlight for modern depth */}
      <path
        d="M19 22.5C22.8 18.6 27.5 17 32 17C36.5 17 41.2 18.6 45 22.5"
        stroke="#FCE7F3"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Soft rosy cheeks */}
      <ellipse cx="18" cy="38.5" rx="3.4" ry="2.1" fill="#F43F5E" opacity="0.28" />
      <ellipse cx="46" cy="38.5" rx="3.4" ry="2.1" fill="#F43F5E" opacity="0.28" />

      {/* Expressive eyes */}
      {mood === "celebrate" ? (
        <>
          <path
            d="M19.5 31.5C20.5 29.2 23.5 29.2 24.5 31.5"
            stroke="#2E0A21"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M39.5 31.5C40.5 29.2 43.5 29.2 44.5 31.5"
            stroke="#2E0A21"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </>
      ) : mood === "peek" ? (
        <>
          <circle cx="22.5" cy="31" r="2.7" fill="#2E0A21" />
          <circle cx="41.5" cy="31" r="2.7" fill="#2E0A21" />
          <circle cx="23.4" cy="30" r="0.9" fill="#FFFFFF" />
          <circle cx="42.4" cy="30" r="0.9" fill="#FFFFFF" />
        </>
      ) : (
        <>
          <circle cx="22" cy="30.5" r="3" fill="#2E0A21" />
          <circle cx="42" cy="30.5" r="3" fill="#2E0A21" />
          <circle cx="23" cy="29.4" r="1.05" fill="#FFFFFF" />
          <circle cx="43" cy="29.4" r="1.05" fill="#FFFFFF" />
        </>
      )}

      {/* Small rounded snout */}
      <ellipse
        cx="32"
        cy="39.5"
        rx="9.5"
        ry="7"
        fill="#F472B6"
        stroke="#1A0512"
        strokeWidth="2.5"
      />

      {/* Nostrils */}
      <ellipse cx="28.6" cy="39.3" rx="1.6" ry="2.3" fill="#6B0F39" />
      <ellipse cx="35.4" cy="39.3" rx="1.6" ry="2.3" fill="#6B0F39" />

      {/* Friendly smile */}
      <path
        d={
          mood === "celebrate"
            ? "M26.5 49C28.2 51.6 35.8 51.6 37.5 49"
            : "M28 49.2C29.8 51 34.2 51 36 49.2"
        }
        stroke="#1A0512"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Subtle celebratory sparkles without clutter */}
      {mood === "celebrate" ? (
        <>
          <path
            d="M8.5 11L9.4 13.4L11.8 14.3L9.4 15.2L8.5 17.6L7.6 15.2L5.2 14.3L7.6 13.4L8.5 11Z"
            fill="#F9A8D4"
          />
          <path
            d="M55.5 9.5L56.3 11.7L58.5 12.5L56.3 13.3L55.5 15.5L54.7 13.3L52.5 12.5L54.7 11.7L55.5 9.5Z"
            fill="#FDE047"
          />
        </>
      ) : null}
    </svg>
  );
}
