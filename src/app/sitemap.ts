import type { MetadataRoute } from "next";
import { getAllFyugos, isGoLocEligible } from "@/data/fyugos";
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
      url: `${baseUrl}/games`,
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

  const fyugos = getAllFyugos();

  const detailRoutes: MetadataRoute.Sitemap = fyugos.map((fyugo) => ({
    url: `${baseUrl}/games/${fyugo.slug}`,
    lastModified,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const playableRoutes: MetadataRoute.Sitemap = fyugos
    .filter((fyugo) => isGoLocEligible(fyugo) && Boolean(fyugo.playableRoute))
    .map((fyugo) => ({
      url: `${baseUrl}${fyugo.playableRoute}`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.95,
    }));

  return [...staticRoutes, ...playableRoutes, ...detailRoutes];
}
