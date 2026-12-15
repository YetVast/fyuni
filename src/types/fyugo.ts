import { z } from "zod";

/**
 * Canonical Fyugo category names retained in the catalogue data model.
 */
export const FYUGO_CATEGORIES = [
  "Puzzle",
  "Memory",
  "Wordplay",
  "Strategy",
  "Adventure",
  "Logic",
] as const;

export const FyugoCategorySchema = z.enum(FYUGO_CATEGORIES);
export type FyugoCategory = z.infer<typeof FyugoCategorySchema>;

export const FYUGO_CATEGORY_SLUGS = [
  "puzzle",
  "memory",
  "wordplay",
  "strategy",
  "adventure",
  "logic",
] as const;

export const FyugoCategorySlugSchema = z.enum(FYUGO_CATEGORY_SLUGS);
export type FyugoCategorySlug = z.infer<typeof FyugoCategorySlugSchema>;

export const FyugoStatusSchema = z.enum(["playable", "coming-soon"]);
export type FyugoStatus = z.infer<typeof FyugoStatusSchema>;

export const FYUGO_EXECUTION_MODES = ["embedded", "external", "showcase"] as const;
export const FyugoExecutionModeSchema = z.enum(FYUGO_EXECUTION_MODES);
export type FyugoExecutionMode = z.infer<typeof FyugoExecutionModeSchema>;

/**
 * Core metadata contract for an individual Fyugo entry in the FYUni catalogue.
 * Enforces GoLoc playability invariants at validation time.
 */
export const FyugoSchema = z
  .object({
    id: z.string().min(1),
    slug: z.string().regex(/^[a-z0-9-]+$/),
    code: z.string().min(1),
    name: z.string().min(1),
    subtitle: z.string().min(1).optional(),
    tagline: z.string().min(1),
    description: z.string().min(1),
    seoDescription: z.string().min(1).optional(),
    overview: z.string().min(1),
    category: FyugoCategorySchema,
    categorySlug: FyugoCategorySlugSchema,
    artwork: z.string().startsWith("/images/fyugos/"),
    artworkAlt: z.string().min(1),
    visualDirection: z.string().min(1),
    status: FyugoStatusSchema,
    executionMode: FyugoExecutionModeSchema,
    playableRoute: z
      .string()
      .regex(/^\/[a-z0-9/-]+$/)
      .optional(),
    featured: z.boolean().default(false),
    playerMode: z.string().min(1),
    sessionStyle: z.string().min(1),
    runtimeTarget: z.string().min(1),
  })
  .superRefine((fyugo, ctx) => {
    if (fyugo.status === "playable" && fyugo.executionMode === "embedded" && !fyugo.playableRoute) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Embedded playable Fyugos must define a playableRoute.",
        path: ["playableRoute"],
      });
    }
    if (fyugo.status !== "playable" && fyugo.playableRoute) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Non-playable Fyugos must not define a playableRoute.",
        path: ["playableRoute"],
      });
    }
  });

export type Fyugo = z.infer<typeof FyugoSchema>;

export const FyugoCategoryMetaSchema = z.object({
  slug: FyugoCategorySlugSchema,
  name: FyugoCategorySchema,
  description: z.string().min(1),
  count: z.number().int().nonnegative(),
});

export type FyugoCategoryMeta = z.infer<typeof FyugoCategoryMetaSchema>;
