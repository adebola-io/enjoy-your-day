-- Push notification registrations (previously kept in memory by the Rust
-- server and lost on every restart).
CREATE TABLE users (
  uuid TEXT PRIMARY KEY,
  timezone TEXT NOT NULL,
  device_token TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE scheduled_notifications (
  user_uuid TEXT NOT NULL REFERENCES users (uuid) ON DELETE CASCADE,
  hours INTEGER NOT NULL CHECK (hours BETWEEN 0 AND 23),
  minutes INTEGER NOT NULL CHECK (minutes BETWEEN 0 AND 59),
  notification TEXT
);

CREATE INDEX scheduled_notifications_by_user ON scheduled_notifications (user_uuid);
CREATE INDEX users_by_timezone ON users (timezone);
