CREATE TABLE workspace (
 id INTEGER PRIMARY KEY CHECK(id=1),
 owner_id TEXT NOT NULL,
 owner_email TEXT NOT NULL
);
