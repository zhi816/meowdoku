import {
defineAction,
z,
type ActionsModule,
} from "@hatch/space-sdk";
import { eq } from "drizzle-orm";
import * as schema from "./schema";

const catStyleSchema = z.object({
  name: z.string().trim().min(1).max(12),
  preset: z.string().max(40),
  fur: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  belly: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  pattern: z.enum(["solid", "tabby", "tuxedo", "calico", "point", "stars", "hearts"]),
  patternColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  eyeColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  eyeStyle: z.enum(["round", "almond", "happy", "sleepy", "wink", "star"]),
  accessory: z.enum([
    "none",
    "bow",
    "crown",
    "glasses",
    "sunglasses",
    "pearl",
    "bowtie",
    "flower",
    "bell",
    "beret",
    "ribbon",
  ]),
  accessoryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  mouth: z.enum(["omega", "smile", "smirk", "open", "fang"]),
  /** 0 = baby-cute, 100 = mature-elegant */
  maturity: z.number().int().min(0).max(100),
  blush: z.boolean(),
  lashes: z.boolean(),
});

export type CatStyle = z.infer<typeof catStyleSchema>;

const progressRow = z.object({
  key: z.string(),
  stars: z.number(),
  bestSeconds: z.number().nullable(),
  completions: z.number(),
});

export const Actions = {
  getState: defineAction({
    description:
      "Returns the saved cat customization and all puzzle progress (stars, best times) for 貓咪數獨.",
    request: z.object({}),
    response: z.object({
      catStyle: catStyleSchema.nullable(),
      progress: z.array(progressRow),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const [setting] = await db
        .select()
        .from(schema.settings)
        .where(eq(schema.settings.id, 1))
        .limit(1);
      let catStyle: CatStyle | null = null;
      if (setting) {
        const parsed = catStyleSchema.safeParse(JSON.parse(setting.catStyle));
        if (parsed.success) catStyle = parsed.data;
      }
      const rows = await db.select().from(schema.progress);
      return {
        catStyle,
        progress: rows.map((r) => ({
          key: r.key,
          stars: r.stars,
          bestSeconds: r.bestSeconds,
          completions: r.completions,
        })),
      };
    },
  }),

  saveCatStyle: defineAction({
    description:
      "Saves the player's customized cat appearance (fur, pattern, eyes, accessory, maturity) so every cat on the board wears it.",
    request: z.object({ catStyle: catStyleSchema }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const json = JSON.stringify(args.catStyle);
      await db
        .insert(schema.settings)
        .values({ id: 1, catStyle: json, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: schema.settings.id,
          set: { catStyle: json, updatedAt: new Date() },
        });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  recordResult: defineAction({
    description:
      "Records a finished puzzle (level or daily challenge) with stars earned and completion time, keeping the best result.",
    request: z.object({
      key: z.string().min(1).max(60),
      stars: z.number().int().min(1).max(3),
      seconds: z.number().int().min(1).max(86400),
    }),
    response: z.object({ progress: z.array(progressRow) }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [existing] = await db
        .select()
        .from(schema.progress)
        .where(eq(schema.progress.key, args.key))
        .limit(1);
      if (existing) {
        await db
          .update(schema.progress)
          .set({
            stars: Math.max(existing.stars, args.stars),
            bestSeconds:
              existing.bestSeconds == null
                ? args.seconds
                : Math.min(existing.bestSeconds, args.seconds),
            completions: existing.completions + 1,
            updatedAt: new Date(),
          })
          .where(eq(schema.progress.key, args.key));
      } else {
        await db.insert(schema.progress).values({
          key: args.key,
          stars: args.stars,
          bestSeconds: args.seconds,
          completions: 1,
          updatedAt: new Date(),
        });
      }
      ctx.invalidateQueries();
      const rows = await db.select().from(schema.progress);
      return {
        progress: rows.map((r) => ({
          key: r.key,
          stars: r.stars,
          bestSeconds: r.bestSeconds,
          completions: r.completions,
        })),
      };
    },
  }),

  resetProgress: defineAction({
    description: "Clears all level and daily-challenge progress (keeps the cat customization).",
    request: z.object({}),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.progress);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
