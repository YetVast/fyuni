import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { metadata as aboutMetadata } from "@/app/about/page";
import { metadata as oneS2dMetadata } from "@/app/fyugos/1s2d/page";
import { generateMetadata as generateFyugoDetailMetadata } from "@/app/fyugos/[slug]/page";
import { metadata as exploreMetadata } from "@/app/fyugos/page";
import { metadata as pandhidokuMetadata } from "@/app/fyugos/pandhidoku/page";
import { metadata as ultimateMetadata } from "@/app/fyugos/ultimate-tic-tac-toe/page";
import { metadata as rootMetadata } from "@/app/layout";
import { metadata as homeMetadata } from "@/app/page";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { getAllFyugos, getFyugoHref } from "@/data/fyugos";
import { resolveCanonicalUrl, resolveSiteBaseUrl } from "@/lib/site";

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe("FYUni SEO metadata, canonical URLs, sitemap, and robots", () => {
  it("configures exact homepage SEO title, description, canonical, Open Graph, Twitter/X, and robots", () => {
    expect(homeMetadata.title).toEqual({
      absolute: "FYUniverse | Explore Interactive Fyugos on FYUni",
    });
    expect(homeMetadata.description).toBe(
      "Explore FYUniverse through FYUni: discover interactive Fyugos, play logic and strategy challenges, and enjoy new digital experiences.",
    );
    expect(homeMetadata.alternates?.canonical).toBe("/");
    expect(homeMetadata.openGraph).toMatchObject({
      title: "FYUniverse | Explore Interactive Fyugos on FYUni",
      description:
        "Explore FYUniverse through FYUni: discover interactive Fyugos, play logic and strategy challenges, and enjoy new digital experiences.",
      siteName: "FYUni",
      type: "website",
      url: "/",
    });
    expect(homeMetadata.openGraph?.images).toBeUndefined();
    expect(homeMetadata.twitter).toMatchObject({
      card: "summary",
      title: "FYUniverse | Explore Interactive Fyugos on FYUni",
      description:
        "Explore FYUniverse through FYUni: discover interactive Fyugos, play logic and strategy challenges, and enjoy new digital experiences.",
    });
    expect(homeMetadata.robots).toEqual({ index: true, follow: true });
    expect(rootMetadata.robots).toMatchObject({ index: true, follow: true });
  });

  it("provides unique, natural-language SEO metadata and canonical URLs for every individual Fyugo", async () => {
    const fyugos = getAllFyugos();
    const seenTitles = new Set<string>();
    const seenDescriptions = new Set<string>();

    for (const fyugo of fyugos) {
      const meta =
        fyugo.slug === "1s2d"
          ? oneS2dMetadata
          : fyugo.slug === "ultimate-tic-tac-toe"
            ? ultimateMetadata
            : fyugo.slug === "pandhidoku"
              ? pandhidokuMetadata
              : await generateFyugoDetailMetadata({
                  params: Promise.resolve({ slug: fyugo.slug }),
                });

      const titleStr = typeof meta.title === "string" ? meta.title : "";
      expect(titleStr.length).toBeGreaterThan(0);
      expect(seenTitles.has(titleStr)).toBe(false);
      seenTitles.add(titleStr);

      expect(meta.description).toBeTruthy();
      expect(seenDescriptions.has(meta.description!)).toBe(false);
      seenDescriptions.add(meta.description!);

      expect(meta.alternates?.canonical).toBe(getFyugoHref(fyugo));
      expect(meta.openGraph?.url).toBe(getFyugoHref(fyugo));
      expect(meta.openGraph?.title).toContain(fyugo.name);
      expect(meta.twitter).toMatchObject({
        card: "summary_large_image",
        title: `${titleStr} — FYUni`,
      });
      expect(meta.robots).toEqual({ index: true, follow: true });

      const diskPath = path.resolve(process.cwd(), "public", fyugo.artwork.replace(/^\//, ""));
      expect(fs.existsSync(diskPath)).toBe(true);
    }

    const unknownMeta = await generateFyugoDetailMetadata({
      params: Promise.resolve({ slug: "does-not-exist" }),
    });
    expect(unknownMeta.robots).toEqual({ index: false, follow: false });

    expect(exploreMetadata.alternates?.canonical).toBe("/fyugos");
    expect(aboutMetadata.alternates?.canonical).toBe("/about");
  });

  it("resolves canonical URLs, sitemap, and robots using configured production domain", () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.SITE_URL;
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "fyuni.example.com";

    expect(resolveSiteBaseUrl().toString()).toBe("https://fyuni.example.com/");
    expect(resolveCanonicalUrl("/fyugos/ultimate-tic-tac-toe")).toBe(
      "https://fyuni.example.com/fyugos/ultimate-tic-tac-toe",
    );

    const sitemapEntries = sitemap();
    const urls = sitemapEntries.map((entry) => entry.url);

    expect(urls).toContain("https://fyuni.example.com/");
    expect(urls).toContain("https://fyuni.example.com/fyugos");
    expect(urls).toContain("https://fyuni.example.com/about");
    expect(urls).toContain("https://fyuni.example.com/fyugos/1s2d");
    expect(urls).toContain("https://fyuni.example.com/fyugos/ultimate-tic-tac-toe");
    expect(urls).toContain("https://fyuni.example.com/fyugos/pandhidoku");
    expect(urls).toContain("https://fyuni.example.com/fyugos/number-nexus");

    const robotsConfig = robots();
    expect(robotsConfig.sitemap).toBe("https://fyuni.example.com/sitemap.xml");
  });
});
