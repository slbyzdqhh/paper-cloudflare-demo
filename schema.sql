CREATE TABLE IF NOT EXISTS papers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  paper_id TEXT,
  title TEXT NOT NULL,
  authors TEXT,
  year INTEGER,
  venue TEXT,
  url TEXT,
  abstract TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
