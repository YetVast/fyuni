import { notFound, redirect } from "next/navigation";
import { getFyugoBySlug, getFyugoHref } from "@/data/fyugos";

export interface LegacyGameDetailRedirectProps {
  params: Promise<{ slug: string }>;
}

export default async function LegacyGameDetailRedirectPage({
  params,
}: LegacyGameDetailRedirectProps) {
  const { slug } = await params;
  const fyugo = getFyugoBySlug(slug);

  if (!fyugo) {
    notFound();
  }

  redirect(getFyugoHref(fyugo));
}
