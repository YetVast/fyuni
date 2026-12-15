/**
 * Resolves the canonical site origin for Next.js metadata, robots, and sitemap generation.
 */
export function resolveSiteBaseUrl(): URL {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim() || process.env.SITE_URL?.trim();
  if (configured) {
    try {
      return new URL(configured);
    } catch {
      // Fall back to Vercel or localhost URL below.
    }
  }

  const vercelUrl =
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() || process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    try {
      return new URL(vercelUrl.startsWith("http") ? vercelUrl : `https://${vercelUrl}`);
    } catch {
      // Fall back to localhost below.
    }
  }

  return new URL("http://localhost:3000");
}

/**
 * Resolves a route path against the configured canonical site origin.
 */
export function resolveCanonicalUrl(pathname: string): string {
  return new URL(pathname, resolveSiteBaseUrl()).toString();
}
