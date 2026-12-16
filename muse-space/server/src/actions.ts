import {
  defineAction,
  z,
  type ActionsModule,
} from "@hatch/space-sdk";
import { eq } from "drizzle-orm";
import * as schema from "./schema";

/**
 * 貓咪拼布 Purrquilt player state, mirrored 1:1 with the client's
 * `src/state/store.ts` State shape. The whole state is one JSON row;
 * the client syncs it (throttled) on every change.
 */

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);

const catStyleSchema = z.object({
  id: z.string().min(1).max(40),
  // may be momentarily empty while the player renames a cat
  name: z.string().max(12),
  species: z.enum(["cat", "dog", "bunny", "bear", "hamster", "panda", "frog"]),
  face: z.enum(["mochi", "classic", "slender", "fluffy"]),
  ears: z.enum(["pointy", "round", "fold", "tufted"]),
  /** pose id from the client's POSES list */
  pose: z.string().min(1).max(40),
  /** 0 = baby-cute, 100 = mature-elegant */
  maturity: z.number().int().min(0).max(100),
  fur: hex,
  muzzle: hex,
  pattern: z.enum([
    "solid",
    "tabby",
    "tuxedo",
    "bicolor",
    "calico",
    "point",
    "cap",
    "patch",
  ]),
  patternColor: hex,
  patternColor2: hex,
  eyes: z.enum(["dot", "bean", "line", "happy", "sleepy", "wink"]),
  eyeColor: hex,
  eyeColor2: hex,
  mouth: z.enum(["omega", "smile", "tiny", "open", "fang"]),
  /** "none" in the doodle style; older saves kept a hex colour */
  nose: z.string().max(20),
  blush: z.boolean(),
  lashes: z.boolean(),
  accessory: z.enum([
    "none",
    "bell",
    "scarf",
    "bowtie",
    "bow",
    "leaf",
    "flower",
    "glasses",
    "beret",
    "headphones",
    "crown",
    "witch",
  ]),
  accColor: hex,
});

const levelResultSchema = z.object({
  stars: z.number().int().min(0).max(3),
  /** best completion time, seconds */
  best: z.number().int().min(0).max(86400),
});

const settingsSchema = z.object({
  sound: z.boolean(),
  haptics: z.boolean(),
  autoCross: z.boolean(),
  showTimer: z.boolean(),
  squad: z.enum(["one", "squad"]),
  tutorialDone: z.boolean(),
  leftHanded: z.boolean(),
});

const savedGameSchema = z.object({
  key: z.string().min(1).max(60),
  marks: z.array(z.number().int().min(0).max(2)).max(100),
  hearts: z.number().int().min(0).max(3),
  seconds: z.number().int().min(0).max(86400),
  hints: z.number().int().min(0).max(999),
});

const stateSchema = z.object({
  v: z.literal(1),
  /** level index ("0".."89") -> result */
  levels: z.record(z.string().max(10), levelResultSchema),
  /** date key "YYYY-MM-DD" -> result */
  daily: z.record(z.string().max(10), levelResultSchema),
  cats: z.array(catStyleSchema).min(1).max(9),
  mainCat: z.string().min(1).max(40),
  settings: settingsSchema,
  saved: savedGameSchema.nullable(),
  seenUnlocks: z.number().int().min(0).max(100000),
  /** pose stickers owned, oldest first ("species:pose"); 7 species x 48 poses */
  stickers: z.array(z.string().min(1).max(40)).max(336),
  newStickers: z.array(z.string().min(1).max(40)).max(336),
  /** level numbering version: 2 = chapters rebalanced toward big boards */
  layout: z.number().int().min(1).max(99),
});

export type GameState = z.infer<typeof stateSchema>;

/** Fresh-player state: the three starter animals （糰子 / 橘子 / 黑糖）, doodle style. */
function initialState(): GameState {
  const base = {
    species: "cat" as const,
    face: "classic" as const,
    ears: "pointy" as const,
    pose: "sit",
    maturity: 25,
    fur: "#fbfaf6",
    muzzle: "#fbfaf6",
    pattern: "solid" as const,
    patternColor: "#eba25c",
    patternColor2: "#3b3634",
    eyes: "dot" as const,
    eyeColor: "#2b2622",
    eyeColor2: "#2b2622",
    mouth: "omega" as const,
    nose: "none",
    blush: false,
    lashes: false,
    accessory: "none" as const,
    accColor: "#d9573b",
  };
  return {
    v: 1,
    levels: {},
    daily: {},
    cats: [
      { ...base, id: "mochi", name: "糰子", face: "mochi" as const, maturity: 5 },
      {
        ...base,
        id: "mikan",
        name: "橘子",
        fur: "#f2bb7c",
        pattern: "tabby" as const,
        patternColor: "#d98b45",
        pose: "loaf",
        eyes: "line" as const,
        maturity: 20,
      },
      {
        ...base,
        id: "kuro",
        name: "黑糖",
        pose: "sideeye",
        fur: "#3a3533",
        eyes: "bean" as const,
        eyeColor: "#ecc94b",
        eyeColor2: "#ecc94b",
        mouth: "tiny" as const,
        maturity: 30,
      },
    ],
    mainCat: "mochi",
    settings: {
      sound: true,
      haptics: true,
      autoCross: true,
      showTimer: true,
      squad: "squad",
      tutorialDone: false,
      leftHanded: false,
    },
    saved: null,
    seenUnlocks: 0,
    stickers: [],
    newStickers: [],
    layout: 2,
  };
}

export const Actions = {
  getState: defineAction({
    description:
      "Returns the saved 貓咪拼布 Purrquilt player state as stored (level/daily stars and best times, animals, stickers, settings, in-progress game; older saves keep their old shape for the client to migrate), creating a fresh one on first play.",
    request: z.object({}),
    // Stored JSON may predate the current shape (pastel cats, no stickers);
    // the client migrates it and saves it back through saveState.
    response: z.object({ state: z.record(z.string(), z.unknown()) }),
    async handler(ctx): Promise<{ state: Record<string, unknown> }> {
      const db = ctx.db<typeof schema>();
      const [row] = await db
        .select()
        .from(schema.gameState)
        .where(eq(schema.gameState.id, 1))
        .limit(1);
      if (row) {
        try {
          const parsed: unknown = JSON.parse(row.stateJson);
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            return { state: parsed as Record<string, unknown> };
          }
        } catch {
          /* corrupt row: fall through to a fresh state */
        }
      }
      const state = initialState();
      await db
        .insert(schema.gameState)
        .values({ id: 1, stateJson: JSON.stringify(state), updatedAt: new Date() })
        .onConflictDoUpdate({
          target: schema.gameState.id,
          set: { stateJson: JSON.stringify(state), updatedAt: new Date() },
        });
      return { state: state as unknown as Record<string, unknown> };
    },
  }),

  saveState: defineAction({
    description:
      "Saves the whole 貓咪拼布 Purrquilt player state (progress, stars, animals, stickers, settings, in-progress game) to the space database.",
    request: z.object({ state: stateSchema }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const json = JSON.stringify(args.state);
      await db
        .insert(schema.gameState)
        .values({ id: 1, stateJson: json, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: schema.gameState.id,
          set: { stateJson: json, updatedAt: new Date() },
        });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
