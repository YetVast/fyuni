import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <section className="mx-auto flex max-w-2xl flex-col items-start gap-5 px-4 py-20 sm:px-8">
      <p className="font-mono text-xs font-medium tracking-wider text-primary uppercase">
        404 · Not Found
      </p>
      <h1 className="text-3xl font-semibold tracking-tight text-foreground">
        This FYUni destination could not be found.
      </h1>
      <p className="text-sm leading-relaxed text-muted-foreground">
        The requested page or Fyugo showcase slug does not exist in the current V0 catalogue.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link href="/games" className={cn(buttonVariants({ variant: "primary", size: "md" }))}>
          <span>Explore Games</span>
        </Link>
        <Link href="/" className={cn(buttonVariants({ variant: "outline", size: "md" }))}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Home</span>
        </Link>
      </div>
    </section>
  );
}
