import type { MetadataRoute } from "next";
import { resolveSiteBaseUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = resolveSiteBaseUrl().toString().replace(/\/$/, "");
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/games", "/fyugos", "/about"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
