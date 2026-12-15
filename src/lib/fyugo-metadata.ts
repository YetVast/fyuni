import type { Metadata } from "next";
import { getFyugoDisplayName, getFyugoHref } from "@/data/fyugos";
import type { Fyugo } from "@/types/fyugo";

/**
 * Builds consistent SEO, canonical, Open Graph, Twitter/X, and robots metadata for any Fyugo page.
 */
export function buildFyugoMetadata(fyugo: Fyugo): Metadata {
  const displayName = getFyugoDisplayName(fyugo);
  const canonicalPath = getFyugoHref(fyugo);
  const description = fyugo.seoDescription ?? fyugo.description;
  const socialTitle = `${displayName} — FYUni`;

  return {
    title: displayName,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: socialTitle,
      description,
      siteName: "FYUni",
      type: "website",
      url: canonicalPath,
      images: [
        {
          url: fyugo.artwork,
          alt: fyugo.artworkAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [
        {
          url: fyugo.artwork,
          alt: fyugo.artworkAlt,
        },
      ],
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}
