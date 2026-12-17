"use client";

import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import type { PlayRecordingState } from "@/components/fyugos/stats/useFyugoPlayPersistence";
import type { PlayerAuthMode } from "@/types/auth";

export interface PlayRecordingBadgeProps {
  authMode: PlayerAuthMode;
  recordingState: PlayRecordingState;
}

/**
 * Non-blocking persistence indicator rendered inside end-of-round banners
 * for authenticated Fyudees only. Never appears for izuzu guests.
 */
export function PlayRecordingBadge({ authMode, recordingState }: PlayRecordingBadgeProps) {
  if (authMode !== "authenticated" || recordingState.status === "idle") {
    return null;
  }

  if (recordingState.status === "saving") {
    return (
      <p className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
        <span>Saving to your Fyudee history...</span>
      </p>
    );
  }

  if (recordingState.status === "saved") {
    return (
      <p className="inline-flex items-center gap-1.5 font-mono text-[11px] text-success">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        <span>Saved to your Fyudee stats &amp; history</span>
      </p>
    );
  }

  return (
    <p className="inline-flex items-center gap-1.5 font-mono text-[11px] text-warning">
      <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{recordingState.message}</span>
    </p>
  );
}
