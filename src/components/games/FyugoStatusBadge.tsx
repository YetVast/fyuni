import { Clock, Play } from "lucide-react";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { getFyugoStatusLabel } from "@/data/fyugos";
import type { FyugoStatus } from "@/types/fyugo";

const STATUS_TONE_MAP: Record<FyugoStatus, BadgeProps["tone"]> = {
  playable: "success",
  "coming-soon": "primary",
};

export interface FyugoStatusBadgeProps {
  status: FyugoStatus;
  className?: string;
}

export function FyugoStatusBadge({ status, className }: FyugoStatusBadgeProps) {
  const label = getFyugoStatusLabel(status);
  const tone = STATUS_TONE_MAP[status];

  return (
    <Badge tone={tone} className={className}>
      {status === "playable" ? (
        <Play className="h-3 w-3" aria-hidden="true" />
      ) : (
        <Clock className="h-3 w-3" aria-hidden="true" />
      )}
      <span>{label}</span>
    </Badge>
  );
}
