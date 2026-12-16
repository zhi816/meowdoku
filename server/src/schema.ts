import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** Single-row settings: the player's customized cat style as JSON. */
export const settings = sqliteTable("settings", {
  id: integer("id").primaryKey(),
  catStyle: text("cat_style").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

/** One row per completed puzzle key: "level-3", "daily-2026-12-16", ... */
export const progress = sqliteTable("progress", {
  key: text("key").primaryKey(),
  stars: integer("stars").notNull().default(0),
  bestSeconds: integer("best_seconds"),
  completions: integer("completions").notNull().default(0),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
