import { z } from "zod";

/**
 * Canonical V0+ Fyugo category names.
 */
export const FYUGO_CATEGORIES = [
  "Puzzle",
  "Memory",
  "Word Game",
  "Strategy",
  "Adventure",
  "Logic",
] as const;

export const FyugoCategorySchema = z.enum(FYUGO_CATEGORIES);
export type FyugoCategory = z.infer<typeof FyugoCategorySchema>;

export const FYUGO_CATEGORY_SLUGS = [
  "puzzle",
  "memory",
  "word-game",
  "strategy",
  "adventure",
  "logic",
] as const;

export const FyugoCategorySlugSchema = z.enum(FYUGO_CATEGORY_SLUGS);
export type FyugoCategorySlug = z.infer<typeof FyugoCategorySlugSchema>;

export const FyugoStatusSchema = z.enum(["playable", "coming-soon"]);
export type FyugoStatus = z.infer<typeof FyugoStatusSchema>;

/**
 * Core metadata contract for an individual Fyugo entry in the FYUni catalogue.
 * Designed so V1 can attach runtime manifests without rewriting discovery UI.
 */
export const FyugoSchema = z.object({
  id: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  code: z.string().min(1),
  name: z.string().min(1),
  tagline: z.string().min(1),
  description: z.string().min(1),
  overview: z.string().min(1),
  category: FyugoCategorySchema,
  categorySlug: FyugoCategorySlugSchema,
  artwork: z.string().startsWith("/images/fyugos/"),
  artworkAlt: z.string().min(1),
  visualDirection: z.string().min(1),
  status: FyugoStatusSchema,
  featured: z.boolean().default(false),
  playerMode: z.string().min(1),
  sessionStyle: z.string().min(1),
  runtimeTarget: z.string().min(1),
});

export type Fyugo = z.infer<typeof FyugoSchema>;

export const FyugoCategoryMetaSchema = z.object({
  slug: FyugoCategorySlugSchema,
  name: FyugoCategorySchema,
  description: z.string().min(1),
  count: z.number().int().nonnegative(),
});

export type FyugoCategoryMeta = z.infer<typeof FyugoCategoryMetaSchema>;
