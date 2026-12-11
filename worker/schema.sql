CREATE TABLE IF NOT EXISTS ideas (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  color TEXT NOT NULL CHECK (color IN ('coral', 'blue', 'sage')),
  sort INTEGER NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  votes INTEGER NOT NULL DEFAULT 0
);
-- One row per (secret, month, network, idea) hash. No IPs. Deleted after 40 days by the daily cron.
CREATE TABLE IF NOT EXISTS voters (
  hash TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS suggestions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  text TEXT NOT NULL,
  hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS suggestions_hash ON suggestions (hash);
