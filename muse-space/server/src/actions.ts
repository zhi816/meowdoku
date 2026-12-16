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
  face: z.enum(["mochi", "classic", "slender", "fluffy"]),
  ears: z.enum(["pointy", "round", "fold", "tufted"]),
  /** 0 = baby-cute, 100 = mature-elegant */
  maturity: z.number().int().min(0).max(100),
  fur: hex,
  muzzle: hex,
  pattern: z.enum([
    "solid",
    "tabby",
    "tuxedo",
    "calico",
    "point",
    "cap",
    "patch",
    "hearts",
    "stars",
  ]),
  patternColor: hex,
  patternColor2: hex,
  eyes: z.enum(["sparkle", "gem", "almond", "happy", "sleepy", "wink"]),
  eyeColor: hex,
  eyeColor2: hex,
  mouth: z.enum(["omega", "smile", "tiny", "open", "fang"]),
  nose: hex,
  blush: z.boolean(),
  lashes: z.boolean(),
  accessory: z.enum([
    "none",
    "bow",
    "flower",
    "leaf",
    "bell",
    "glasses",
    "bowtie",
    "scarf",
    "beret",
    "headphones",
    "pearls",
    "monocle",
    "crown",
    "tiara",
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
});

export type GameState = z.infer<typeof stateSchema>;

/** Fresh-player state: the three starter cats （糰子 / 橘子 / 黑糖）. */
function initialState(): GameState {
  const base = {
    face: "classic" as const,
    ears: "pointy" as const,
    maturity: 30,
    fur: "#f7efe3",
    muzzle: "#ffffff",
    pattern: "solid" as const,
    patternColor: "#e59a52",
    patternColor2: "#3b3236",
    eyes: "sparkle" as const,
    eyeColor: "#7cc3e8",
    eyeColor2: "#7cc3e8",
    mouth: "omega" as const,
    nose: "#f08a9c",
    blush: true,
    lashes: false,
    accessory: "none" as const,
    accColor: "#f07f9a",
  };
  return {
    v: 1,
    levels: {},
    daily: {},
    cats: [
      {
        ...base,
        id: "mochi",
        name: "糰子",
        face: "mochi",
        ears: "round",
        maturity: 8,
        fur: "#fbf5ec",
        accessory: "bow",
        accColor: "#f48fb1",
      },
      {
        ...base,
        id: "mikan",
        name: "橘子",
        fur: "#f6b46b",
        muzzle: "#fff4e6",
        pattern: "tabby",
        patternColor: "#df8a3c",
        eyeColor: "#f2c14e",
        eyeColor2: "#f2c14e",
        accessory: "leaf",
        accColor: "#8fc46b",
        maturity: 22,
      },
      {
        ...base,
        id: "kuro",
        name: "黑糖",
        fur: "#3a3337",
        muzzle: "#4a4247",
        eyes: "gem",
        eyeColor: "#f5d04f",
        eyeColor2: "#f5d04f",
        mouth: "tiny",
        nose: "#d98c9a",
        blush: false,
        accessory: "bell",
        accColor: "#e2556a",
        maturity: 35,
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
  };
}

export const Actions = {
  getState: defineAction({
    description:
      "Returns the saved 貓咪拼布 Purrquilt player state (level/daily stars and best times, cats, settings, in-progress game), creating a fresh one on first play.",
    request: z.object({}),
    response: z.object({ state: stateSchema }),
    async handler(ctx): Promise<{ state: GameState }> {
      const db = ctx.db<typeof schema>();
      const [row] = await db
        .select()
        .from(schema.gameState)
        .where(eq(schema.gameState.id, 1))
        .limit(1);
      if (row) {
        const parsed = stateSchema.safeParse(JSON.parse(row.stateJson));
        if (parsed.success) return { state: parsed.data };
      }
      const state = initialState();
      await db
        .insert(schema.gameState)
        .values({ id: 1, stateJson: JSON.stringify(state), updatedAt: new Date() })
        .onConflictDoUpdate({
          target: schema.gameState.id,
          set: { stateJson: JSON.stringify(state), updatedAt: new Date() },
        });
      return { state };
    },
  }),

  saveState: defineAction({
    description:
      "Saves the whole 貓咪拼布 Purrquilt player state (progress, stars, cats, settings, in-progress game) to the space database.",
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
