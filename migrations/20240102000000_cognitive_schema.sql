CREATE TABLE IF NOT EXISTS ErrorTaxonomy (
    error_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT
);

CREATE TABLE IF NOT EXISTS MemoryRecords (
    record_id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    error_id INTEGER NOT NULL,
    context TEXT NOT NULL,
    count INTEGER NOT NULL DEFAULT 0,
    first_seen TEXT NOT NULL DEFAULT (datetime('now')),
    last_seen TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES Users(user_id),
    FOREIGN KEY (error_id) REFERENCES ErrorTaxonomy(error_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_memoryrecords_user_error_context ON MemoryRecords(user_id, error_id, context);
CREATE INDEX IF NOT EXISTS idx_memoryrecords_user ON MemoryRecords(user_id);
CREATE INDEX IF NOT EXISTS idx_memoryrecords_error ON MemoryRecords(error_id);
