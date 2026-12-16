import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/**
 * Single-row store for the whole 貓咪拼布 Purrquilt player state as JSON:
 * level/daily results (stars + best times), the player's cats, settings,
 * the in-progress saved game and unlock bookkeeping. The client keeps the
 * authoritative in-memory copy while playing and syncs it here (throttled),
 * so progress survives across devices instead of living in localStorage.
 */
export const gameState = sqliteTable("game_state", {
  id: integer("id").primaryKey(),
  stateJson: text("state_json").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
