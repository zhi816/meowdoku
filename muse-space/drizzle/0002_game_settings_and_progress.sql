DROP TABLE IF EXISTS entries;
--> statement-breakpoint
DROP TABLE IF EXISTS entry_details;
--> statement-breakpoint
CREATE TABLE settings (
  id INTEGER PRIMARY KEY,
  cat_style TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE progress (
  key TEXT PRIMARY KEY,
  stars INTEGER NOT NULL DEFAULT 0,
  best_seconds INTEGER,
  completions INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);
