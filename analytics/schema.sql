-- One row per event. A page view and a click are the same shape, so a single
-- table answers both "which page was read" and "what was clicked".
--
-- No IP address and no user agent string is stored: the country comes from
-- Cloudflare's edge and the browser and system are reduced to a short name
-- before the row is written. `visitor` is the random id from the first-party
-- cookie, and `session` is a random id kept in sessionStorage.
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,
  day TEXT NOT NULL,
  kind TEXT NOT NULL,
  path TEXT NOT NULL,
  lang TEXT,
  referrer TEXT,
  country TEXT,
  browser TEXT,
  os TEXT,
  width INTEGER,
  visitor TEXT,
  -- `is_returning`, not `returning`: RETURNING is a keyword in SQLite 3.35 and
  -- later, and D1 refused the column as `returning`.
  is_returning INTEGER NOT NULL DEFAULT 0,
  event TEXT,
  target TEXT
);

CREATE INDEX IF NOT EXISTS events_ts ON events (ts);
CREATE INDEX IF NOT EXISTS events_day ON events (day);
CREATE INDEX IF NOT EXISTS events_kind ON events (kind, ts);
