// Database schema for Temora. Executed on every start with IF NOT EXISTS,
// so a fresh database file is created automatically. Changes to existing tables
// go in upgrade.ts as well, because IF NOT EXISTS leaves an existing table as it is.
export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name     TEXT    NOT NULL,
  email         TEXT    NOT NULL UNIQUE,
  phone         TEXT,
  password_hash TEXT    NOT NULL,
  role          TEXT    NOT NULL CHECK (role IN ('client','provider','admin')),
  is_active     INTEGER NOT NULL DEFAULT 1,
  created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS provider_profiles (
  user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  specialty  TEXT NOT NULL,
  bio        TEXT,
  location   TEXT
);

CREATE TABLE IF NOT EXISTS services (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  provider_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name             TEXT    NOT NULL,
  description      TEXT,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes BETWEEN 10 AND 240),
  is_active        INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS availability (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  provider_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time  TEXT    NOT NULL,
  end_time    TEXT    NOT NULL,
  CHECK (start_time < end_time)
);

CREATE TABLE IF NOT EXISTS time_off (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  provider_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  off_date    TEXT    NOT NULL,
  reason      TEXT,
  UNIQUE (provider_id, off_date)
);

CREATE TABLE IF NOT EXISTS appointments (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  reference_code TEXT    NOT NULL UNIQUE,
  client_id      INTEGER NOT NULL REFERENCES users(id),
  provider_id    INTEGER NOT NULL REFERENCES users(id),
  service_id     INTEGER NOT NULL REFERENCES services(id),
  service_name   TEXT,
  start_at       TEXT    NOT NULL,
  end_at         TEXT    NOT NULL,
  status         TEXT    NOT NULL DEFAULT 'booked'
                 CHECK (status IN ('booked','completed','cancelled','no_show')),
  notes          TEXT,
  cancel_reason  TEXT,
  cancelled_by   INTEGER REFERENCES users(id),
  created_at     TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at     TEXT    NOT NULL DEFAULT (datetime('now')),
  CHECK (start_at < end_at)
);
CREATE INDEX IF NOT EXISTS idx_appt_provider_time ON appointments(provider_id, start_at);
CREATE INDEX IF NOT EXISTS idx_appt_client_time   ON appointments(client_id, start_at);

CREATE TABLE IF NOT EXISTS appointment_events (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  appointment_id INTEGER NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  actor_id       INTEGER REFERENCES users(id),
  event_type     TEXT    NOT NULL
                 CHECK (event_type IN ('created','rescheduled','cancelled','completed','no_show','reminder_sent')),
  details        TEXT,
  created_at     TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS reminders (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  appointment_id INTEGER NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  hours_before   INTEGER NOT NULL,
  status         TEXT    NOT NULL CHECK (status IN ('sent','skipped')),
  created_at     TEXT    NOT NULL DEFAULT (datetime('now')),
  UNIQUE (appointment_id, hours_before)
);

CREATE TABLE IF NOT EXISTS notifications (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title      TEXT    NOT NULL,
  message    TEXT    NOT NULL,
  link       TEXT,
  is_read    INTEGER NOT NULL DEFAULT 0,
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS email_outbox (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  to_email   TEXT NOT NULL,
  subject    TEXT NOT NULL,
  body       TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'logged' CHECK (status IN ('logged','sent','failed')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;
