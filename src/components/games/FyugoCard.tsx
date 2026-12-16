import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { FyugoStatusBadge } from "@/components/games/FyugoStatusBadge";
import { GoIzuzuCardLink } from "@/components/guest/GoIzuzuCardLink";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button-variants";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getFyugoDisplayName, getFyugoHref, isGoLocEligible } from "@/data/fyugos";
import { cn } from "@/lib/utils";
import type { Fyugo } from "@/types/fyugo";

export interface FyugoCardProps {
  fyugo: Fyugo;
  featured?: boolean;
  priorityImage?: boolean;
}

export function FyugoCard({ fyugo, featured = false, priorityImage = false }: FyugoCardProps) {
  const href = getFyugoHref(fyugo);
  const displayName = getFyugoDisplayName(fyugo);
  const goLocEligible = isGoLocEligible(fyugo);

  return (
    <Card
      brandEmphasis={featured || goLocEligible}
      className={cn(
        "group flex h-full flex-col overflow-hidden transition-colors duration-200 hover:border-brand-border",
      )}
    >
      <Link
        href={href}
        aria-label={`Go Fyugo: ${displayName}`}
        className="relative block aspect-video w-full overflow-hidden border-b border-border bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <Image
          src={fyugo.artwork}
          alt={fyugo.artworkAlt}
          fill
          priority={priorityImage}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-200 group-hover:scale-[1.02]"
        />
      </Link>

      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge tone="neutral">{fyugo.category}</Badge>
          </div>
          <div className="flex items-center gap-1.5">
            {goLocEligible ? <Badge tone="accent">GoLoc</Badge> : null}
            <FyugoStatusBadge status={fyugo.status} />
          </div>
        </div>
        <CardTitle className="pt-1.5">
          <Link
            href={href}
            className="rounded-[var(--radius)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {displayName}
          </Link>
        </CardTitle>
      </CardHeader>

      <CardContent className="flex-1">
        <CardDescription>{fyugo.description}</CardDescription>
      </CardContent>

      <CardFooter>
        {goLocEligible ? (
          <GoIzuzuCardLink href={href} fyugoName={displayName} />
        ) : (
          <span className="font-mono text-xs text-muted-foreground">{fyugo.playerMode}</span>
        )}
        <Link
          href={href}
          className={cn(
            buttonVariants({
              variant: goLocEligible || featured ? "primary" : "secondary",
              size: "sm",
            }),
          )}
        >
          <span>Go Fyugo</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </CardFooter>
    </Card>
  );
}
