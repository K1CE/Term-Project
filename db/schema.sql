CREATE TABLE IF NOT EXISTS users (
  user_id       INTEGER PRIMARY KEY AUTOINCREMENT,
  first_name    TEXT NOT NULL,
  last_name     TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cart_items (
  user_id     INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  specimen_id INTEGER NOT NULL,
  PRIMARY KEY (user_id, specimen_id)
);
