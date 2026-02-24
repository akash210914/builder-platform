CREATE TABLE IF NOT EXISTS servers (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  host        TEXT NOT NULL,
  port        INTEGER NOT NULL DEFAULT 22,
  environment TEXT NOT NULL DEFAULT 'production' CHECK(environment IN ('production', 'staging', 'dev')),
  description TEXT,
  is_active   INTEGER NOT NULL DEFAULT 1,
  created_at  DATETIME NOT NULL DEFAULT (datetime('now')),
  updated_at  DATETIME NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ssh_credentials (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  server_id       INTEGER NOT NULL REFERENCES servers(id) ON DELETE CASCADE,
  username        TEXT NOT NULL,
  auth_type       TEXT NOT NULL CHECK(auth_type IN ('key', 'password')),
  private_key_enc TEXT,
  password_enc    TEXT,
  passphrase_enc  TEXT,
  created_at      DATETIME NOT NULL DEFAULT (datetime('now')),
  updated_at      DATETIME NOT NULL DEFAULT (datetime('now'))
);
