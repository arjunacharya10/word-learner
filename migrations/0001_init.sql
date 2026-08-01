CREATE TABLE users (
  github_id    INTEGER PRIMARY KEY,
  github_login TEXT NOT NULL,
  created_at   TEXT NOT NULL
);

-- server_seq (not a client timestamp) is the sync cursor, deliberately independent
-- of client-reported time so cross-device sync never has to reason about clock skew.
CREATE TABLE words (
  server_seq INTEGER PRIMARY KEY AUTOINCREMENT,
  id         TEXT NOT NULL UNIQUE,
  word       TEXT NOT NULL,
  data       TEXT NOT NULL,
  source     TEXT NOT NULL,
  created_at TEXT NOT NULL,
  github_id  INTEGER NOT NULL REFERENCES users(github_id)
);
CREATE INDEX idx_words_user_seq ON words(github_id, server_seq);
CREATE UNIQUE INDEX idx_words_user_word ON words(github_id, word);

-- `day` is computed client-side in the device's local timezone and stored as-is —
-- never recomputed server-side, to avoid the classic heatmap UTC-boundary bug.
CREATE TABLE events (
  server_seq  INTEGER PRIMARY KEY AUTOINCREMENT,
  id          TEXT NOT NULL UNIQUE,
  word        TEXT NOT NULL,
  type        TEXT NOT NULL CHECK(type IN ('lookup', 'quiz_correct', 'quiz_incorrect')),
  occurred_at TEXT NOT NULL,
  day         TEXT NOT NULL,
  created_at  TEXT NOT NULL,
  github_id   INTEGER NOT NULL REFERENCES users(github_id)
);
CREATE INDEX idx_events_user_seq ON events(github_id, server_seq);
CREATE INDEX idx_events_user_day ON events(github_id, day);

CREATE TABLE sessions (
  token      TEXT PRIMARY KEY,
  github_id  INTEGER NOT NULL REFERENCES users(github_id),
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX idx_sessions_expires ON sessions(expires_at);
