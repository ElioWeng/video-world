-- Video World D1 schema (plan v3.2 §9). Not applied anywhere yet.
PRAGMA foreign_keys = ON;

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,          -- pbkdf2-sha256$100000$<salt>$<hash> (versioned)
  email_verified INTEGER NOT NULL DEFAULT 0,
  email_verified_at INTEGER,
  password_updated_at INTEGER NOT NULL,
  failed_login_count INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER,
  created_at INTEGER NOT NULL
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  token_hash TEXT NOT NULL UNIQUE,      -- SHA-256 of session token, never plaintext
  revoked INTEGER NOT NULL DEFAULT 0,
  revoked_at INTEGER,
  last_used_at INTEGER,
  user_agent TEXT,
  ip_hash TEXT,                          -- hash of CF-Connecting-IP only
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_sessions_user ON sessions(user_id);

CREATE TABLE favorites (
  user_id TEXT NOT NULL REFERENCES users(id),
  video_id TEXT NOT NULL,
  title TEXT, source TEXT,
  added_at INTEGER NOT NULL,
  deleted_at INTEGER,                    -- tombstone, kept 90 days
  PRIMARY KEY (user_id, video_id)
);

CREATE TABLE history (
  user_id TEXT NOT NULL REFERENCES users(id),
  video_id TEXT NOT NULL,
  title TEXT, source TEXT,
  progress REAL NOT NULL DEFAULT 0,
  duration REAL,
  watched_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, video_id)
);

CREATE TABLE playlists (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX idx_playlists_user ON playlists(user_id);

CREATE TABLE playlist_items (
  playlist_id TEXT NOT NULL REFERENCES playlists(id),
  video_id TEXT NOT NULL,
  title TEXT, source TEXT,
  position INTEGER NOT NULL DEFAULT 0,
  added_at INTEGER NOT NULL,
  deleted_at INTEGER,                    -- tombstone
  PRIMARY KEY (playlist_id, video_id)
);

CREATE TABLE sync_ops (
  user_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  applied_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, idempotency_key)
);

CREATE TABLE login_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT, ip_hash TEXT,
  success INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_login_attempts_email_time ON login_attempts(email, created_at);

CREATE TABLE password_reset_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  token_hash TEXT NOT NULL UNIQUE,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);

CREATE TABLE email_verification_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  token_hash TEXT NOT NULL UNIQUE,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);

CREATE TABLE email_send_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT, kind TEXT, status TEXT,
  created_at INTEGER NOT NULL
);
