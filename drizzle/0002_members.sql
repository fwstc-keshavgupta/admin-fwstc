CREATE TABLE members (
 email TEXT PRIMARY KEY,
 role TEXT NOT NULL CHECK(role IN ('admin','seo','sales','manager','reviewer')),
 active INTEGER NOT NULL DEFAULT 1,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
