BEGIN;

CREATE TABLE IF NOT EXISTS Users (
  user_id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  rating INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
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
  moves_count INTEGER DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES Users(user_id),
  FOREIGN KEY (opponent_id) REFERENCES Users(user_id),
  FOREIGN KEY (white_player_id) REFERENCES Users(user_id),
  FOREIGN KEY (black_player_id) REFERENCES Users(user_id)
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

CREATE TABLE IF NOT EXISTS ErrorTaxonomy (
  error_id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS MoveErrors (
  error_occurrence_id INTEGER PRIMARY KEY AUTOINCREMENT,
  move_id INTEGER NOT NULL,
  error_id INTEGER NOT NULL,
  FOREIGN KEY (move_id) REFERENCES Moves(move_id),
  FOREIGN KEY (error_id) REFERENCES ErrorTaxonomy(error_id)
);

CREATE TABLE IF NOT EXISTS MemoryRecords (
  record_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  error_id INTEGER NOT NULL,
  context TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  first_seen TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES Users(user_id),
  FOREIGN KEY (error_id) REFERENCES ErrorTaxonomy(error_id)
);

CREATE TABLE IF NOT EXISTS Openings (
  opening_id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  eco_code TEXT,
  moves_sequence TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS UserOpenings (
  user_opening_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  opening_id INTEGER NOT NULL,
  games_played INTEGER NOT NULL DEFAULT 0,
  games_completed INTEGER NOT NULL DEFAULT 0,
  games_deviated INTEGER NOT NULL DEFAULT 0,
  last_played TEXT,
  FOREIGN KEY (user_id) REFERENCES Users(user_id),
  FOREIGN KEY (opening_id) REFERENCES Openings(opening_id)
);

CREATE INDEX IF NOT EXISTS idx_games_user_id ON Games(user_id);
CREATE INDEX IF NOT EXISTS idx_games_opponent_id ON Games(opponent_id);
CREATE INDEX IF NOT EXISTS idx_games_white_player_id ON Games(white_player_id);
CREATE INDEX IF NOT EXISTS idx_games_black_player_id ON Games(black_player_id);
CREATE INDEX IF NOT EXISTS idx_moves_game_ply ON Moves(game_id, ply);
CREATE INDEX IF NOT EXISTS idx_moveerrors_move_id ON MoveErrors(move_id);
CREATE INDEX IF NOT EXISTS idx_moveerrors_error_id ON MoveErrors(error_id);
CREATE INDEX IF NOT EXISTS idx_memoryrecords_user_error ON MemoryRecords(user_id, error_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_useropenings_user_opening ON UserOpenings(user_id, opening_id);
CREATE INDEX IF NOT EXISTS idx_openings_eco_code ON Openings(eco_code);

COMMIT;
