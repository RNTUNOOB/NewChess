CREATE TABLE IF NOT EXISTS Blunders (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    game_id TEXT NOT NULL,
    fen_before TEXT NOT NULL,
    played_move TEXT NOT NULL,
    best_move TEXT NOT NULL,
    eval_before REAL NOT NULL,
    eval_after REAL NOT NULL,
    eval_drop REAL NOT NULL,
    move_number INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (game_id) REFERENCES Games(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_blunders_game_id ON Blunders(game_id);
CREATE INDEX IF NOT EXISTS idx_blunders_user_id ON Blunders(user_id);
