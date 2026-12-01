-- Cloudflare D1 schema for Ahmad Raza's portfolio.
-- Apply with:  npm run db:migrate:local   /   npm run db:migrate
-- The app also creates these tables lazily on its first D1 request, so a fresh
-- deployment works even before the CLI migration is run.

CREATE TABLE IF NOT EXISTS projects (
  position    INTEGER PRIMARY KEY,
  slug        TEXT NOT NULL,
  payload     TEXT NOT NULL,
  updated_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_projects_slug ON projects(slug);

-- The Life wall is kept as one document so a reaction or a new post is a
-- single upsert instead of a multi-statement transaction.
CREATE TABLE IF NOT EXISTS documents (
  key         TEXT PRIMARY KEY,
  payload     TEXT NOT NULL,
  updated_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS counters (
  name   TEXT PRIMARY KEY,
  value  INTEGER NOT NULL DEFAULT 0
);

INSERT OR IGNORE INTO counters (name, value) VALUES ('visitors', 20);

-- One row per visitor reaction (Life posts and the About page). The voter is
-- a salted hash of an anonymous cookie id, never an IP or a name.
CREATE TABLE IF NOT EXISTS reactions (
  target      TEXT NOT NULL,
  emoji       TEXT NOT NULL,
  voter       TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (target, emoji, voter)
);

-- Cookieless unique visits: one row per (UTC day, salted one-way hash of
-- IP + user agent + day). Rows older than yesterday are pruned by the app.
CREATE TABLE IF NOT EXISTS visits (
  day      TEXT NOT NULL,
  visitor  TEXT NOT NULL,
  number   INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, visitor)
);

-- Key/value settings the server generates for itself (salts, session secret).
CREATE TABLE IF NOT EXISTS meta (
  k  TEXT PRIMARY KEY,
  v  TEXT NOT NULL
);

-- /space: PIN + password hashes (PBKDF2-SHA256), sessions, unlock attempts,
-- the private canvas items and the public links wallet.
CREATE TABLE IF NOT EXISTS space_auth (
  id          INTEGER PRIMARY KEY CHECK (id = 1),
  pin_hash    TEXT NOT NULL,
  pin_salt    TEXT NOT NULL,
  pass_hash   TEXT NOT NULL,
  pass_salt   TEXT NOT NULL,
  iterations  INTEGER NOT NULL,
  updated_at  TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS space_sessions (
  token_hash  TEXT PRIMARY KEY,
  expires_at  INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS space_attempts (
  scope       TEXT PRIMARY KEY,
  fails       INTEGER NOT NULL,
  first_at    INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS space_items (
  id          TEXT PRIMARY KEY,
  kind        TEXT NOT NULL,
  x REAL NOT NULL, y REAL NOT NULL, w REAL NOT NULL, h REAL NOT NULL,
  z           INTEGER NOT NULL DEFAULT 0,
  payload     TEXT NOT NULL,
  updated_at  INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS space_links (
  id          TEXT PRIMARY KEY,
  position    INTEGER NOT NULL,
  label       TEXT NOT NULL,
  sub         TEXT NOT NULL,
  href        TEXT NOT NULL,
  kind        TEXT NOT NULL,
  updated_at  INTEGER NOT NULL
);
