CREATE TABLE IF NOT EXISTS TheoryChunks (
    chunk_id INTEGER PRIMARY KEY AUTOINCREMENT,
    eco_code TEXT,
    opening_name TEXT,
    concept_tag TEXT,
    move_range_start INTEGER,
    move_range_end INTEGER,
    text TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_theorychunks_eco ON TheoryChunks(eco_code);
CREATE INDEX IF NOT EXISTS idx_theorychunks_concept ON TheoryChunks(concept_tag);
CREATE INDEX IF NOT EXISTS idx_theorychunks_opening ON TheoryChunks(opening_name);

CREATE TABLE IF NOT EXISTS TheoryVectors (
    chunk_id INTEGER PRIMARY KEY,
    embedding TEXT NOT NULL,
    FOREIGN KEY (chunk_id) REFERENCES TheoryChunks(chunk_id) ON DELETE CASCADE
);
