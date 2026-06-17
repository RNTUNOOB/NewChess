CREATE TABLE IF NOT EXISTS Users (
    user_id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    rating INTEGER,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS Openings (
    opening_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    eco_code TEXT,
    moves_sequence TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS Games (
    game_id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    opponent_id INTEGER,
    white_player_id INTEGER NOT NULL,
    black_player_id INTEGER NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT,
    result TEXT NOT NULL,
    event TEXT,
    site TEXT,
    eco TEXT,
    moves_count INTEGER,
    FOREIGN KEY (user_id) REFERENCES Users(user_id)
);

CREATE TABLE IF NOT EXISTS Moves (
    move_id INTEGER PRIMARY KEY AUTOINCREMENT,
    game_id INTEGER NOT NULL,
    ply INTEGER NOT NULL,
    from_square TEXT NOT NULL,
    to_square TEXT NOT NULL,
    piece TEXT NOT NULL,
    san_notation TEXT NOT NULL,
    evaluation INTEGER,
    best_move TEXT,
    FOREIGN KEY (game_id) REFERENCES Games(game_id)
);

CREATE TABLE IF NOT EXISTS MoveErrors (
    move_error_id INTEGER PRIMARY KEY AUTOINCREMENT,
    move_id INTEGER NOT NULL,
    error_id INTEGER NOT NULL,
    FOREIGN KEY (move_id) REFERENCES Moves(move_id)
);

CREATE TABLE IF NOT EXISTS UserOpenings (
    user_id INTEGER NOT NULL,
    opening_id INTEGER NOT NULL,
    games_played INTEGER NOT NULL DEFAULT 0,
    games_completed INTEGER NOT NULL DEFAULT 0,
    games_deviated INTEGER NOT NULL DEFAULT 0,
    last_played TEXT,
    PRIMARY KEY (user_id, opening_id),
    FOREIGN KEY (user_id) REFERENCES Users(user_id),
    FOREIGN KEY (opening_id) REFERENCES Openings(opening_id)
);
