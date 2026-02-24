CREATE TABLE IF NOT EXISTS metric_snapshots (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  server_id    INTEGER NOT NULL REFERENCES servers(id) ON DELETE CASCADE,
  collected_at DATETIME NOT NULL DEFAULT (datetime('now')),
  cpu_json     TEXT NOT NULL,
  memory_json  TEXT NOT NULL,
  disk_json    TEXT NOT NULL,
  network_json TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_metric_snapshots_server_time
  ON metric_snapshots(server_id, collected_at DESC);

CREATE TABLE IF NOT EXISTS container_snapshots (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  server_id      INTEGER NOT NULL REFERENCES servers(id) ON DELETE CASCADE,
  collected_at   DATETIME NOT NULL DEFAULT (datetime('now')),
  containers_json TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_container_snapshots_server_time
  ON container_snapshots(server_id, collected_at DESC);
