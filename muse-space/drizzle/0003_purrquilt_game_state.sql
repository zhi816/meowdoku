DROP TABLE IF EXISTS settings;
--> statement-breakpoint
DROP TABLE IF EXISTS progress;
--> statement-breakpoint
CREATE TABLE game_state (
  id INTEGER PRIMARY KEY,
  state_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
