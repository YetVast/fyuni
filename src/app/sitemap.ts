import type { MetadataRoute } from "next";
import { getAllFyugos, getFyugoHref, isGoLocEligible } from "@/data/fyugos";
import { resolveSiteBaseUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = resolveSiteBaseUrl().toString().replace(/\/$/, "");
  const lastModified = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${baseUrl}/fyugos`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/about`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];

  const fyugoRoutes: MetadataRoute.Sitemap = getAllFyugos().map((fyugo) => ({
    url: `${baseUrl}${getFyugoHref(fyugo)}`,
    lastModified,
    changeFrequency: "weekly",
    priority: isGoLocEligible(fyugo) ? 0.95 : 0.8,
  }));

  return [...staticRoutes, ...fyugoRoutes];
}
