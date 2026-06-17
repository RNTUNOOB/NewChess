use serde::Serialize;
use sqlx::{FromRow, SqlitePool};

#[derive(Serialize, FromRow)]
pub struct User {
  pub user_id: i64,
  pub username: String,
  pub rating: Option<i64>,
  pub created_at: String,
  pub updated_at: String,
}

#[derive(Serialize, FromRow)]
pub struct Opening {
  pub opening_id: i64,
  pub name: String,
  pub eco_code: Option<String>,
  pub moves_sequence: String,
}

#[derive(Serialize, FromRow)]
pub struct OpeningMatch {
  pub opening_id: i64,
  pub name: String,
  pub eco_code: Option<String>,
  pub moves_sequence: String,
  pub depth_matched: i64,
}

fn count_ply(moves_sequence: &str) -> i64 {
  moves_sequence
    .trim()
    .replace("...", "")
    .replace("..", "")
    .replace("1.", "")
    .replace("2.", "")
    .replace("3.", "")
    .replace("4.", "")
    .replace("5.", "")
    .replace("6.", "")
    .replace("7.", "")
    .replace("8.", "")
    .replace("9.", "")
    .split_whitespace()
    .filter(|token| !token.trim().is_empty())
    .count() as i64
}

pub async fn find_deepest_opening_match(
  pool: &SqlitePool,
  moves_sequence: &str,
) -> Result<Option<OpeningMatch>, sqlx::Error> {
  let normalized = moves_sequence.trim();
  if normalized.is_empty() {
    return Ok(None);
  }

  let opening = sqlx::query_as::<_, Opening>(
    "SELECT opening_id, name, eco_code, moves_sequence FROM Openings WHERE instr(?, moves_sequence) = 1 ORDER BY LENGTH(moves_sequence) DESC LIMIT 1"
  )
  .bind(normalized)
  .fetch_optional(pool)
  .await?;

  Ok(opening.map(|opening| OpeningMatch {
    depth_matched: count_ply(&opening.moves_sequence),
    opening_id: opening.opening_id,
    name: opening.name,
    eco_code: opening.eco_code,
    moves_sequence: opening.moves_sequence,
  }))
}

pub async fn create_user(
  pool: &SqlitePool,
  username: &str,
  rating: Option<i64>,
) -> Result<i64, sqlx::Error> {
  let result = sqlx::query(
    "INSERT INTO Users (username, rating) VALUES (?, ?)"
  )
  .bind(username)
  .bind(rating)
  .execute(pool)
  .await?;

  Ok(result.last_insert_rowid())
}

pub async fn get_user_by_username(
  pool: &SqlitePool,
  username: &str,
) -> Result<Option<User>, sqlx::Error> {
  let user = sqlx::query_as::<_, User>(
    "SELECT user_id, username, rating, created_at, updated_at FROM Users WHERE username = ?"
  )
  .bind(username)
  .fetch_optional(pool)
  .await?;

  Ok(user)
}

pub async fn create_game(
  pool: &SqlitePool,
  user_id: i64,
  opponent_id: Option<i64>,
  white_player_id: i64,
  black_player_id: i64,
  start_time: &str,
  end_time: Option<&str>,
  result: &str,
  event: Option<&str>,
  site: Option<&str>,
  eco: Option<&str>,
  moves_count: Option<i64>,
) -> Result<i64, sqlx::Error> {
  let result = sqlx::query(
    "INSERT INTO Games (user_id, opponent_id, white_player_id, black_player_id, start_time, end_time, result, event, site, eco, moves_count) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
  )
  .bind(user_id)
  .bind(opponent_id)
  .bind(white_player_id)
  .bind(black_player_id)
  .bind(start_time)
  .bind(end_time)
  .bind(result)
  .bind(event)
  .bind(site)
  .bind(eco)
  .bind(moves_count)
  .execute(pool)
  .await?;

  Ok(result.last_insert_rowid())
}

pub async fn create_move(
  pool: &SqlitePool,
  game_id: i64,
  ply: i64,
  from_square: &str,
  to_square: &str,
  piece: &str,
  san_notation: &str,
  evaluation: Option<i64>,
  best_move: Option<&str>,
) -> Result<i64, sqlx::Error> {
  let result = sqlx::query(
    "INSERT INTO Moves (game_id, ply, from_square, to_square, piece, san_notation, evaluation, best_move) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  )
  .bind(game_id)
  .bind(ply)
  .bind(from_square)
  .bind(to_square)
  .bind(piece)
  .bind(san_notation)
  .bind(evaluation)
  .bind(best_move)
  .execute(pool)
  .await?;

  Ok(result.last_insert_rowid())
}

pub async fn record_move_error(
  pool: &SqlitePool,
  move_id: i64,
  error_id: i64,
) -> Result<i64, sqlx::Error> {
  let result = sqlx::query(
    "INSERT INTO MoveErrors (move_id, error_id) VALUES (?, ?)"
  )
  .bind(move_id)
  .bind(error_id)
  .execute(pool)
  .await?;

  Ok(result.last_insert_rowid())
}

pub async fn create_opening(
  pool: &SqlitePool,
  name: &str,
  eco_code: Option<&str>,
  moves_sequence: &str,
) -> Result<i64, sqlx::Error> {
  let result = sqlx::query(
    "INSERT INTO Openings (name, eco_code, moves_sequence) VALUES (?, ?, ?)"
  )
  .bind(name)
  .bind(eco_code)
  .bind(moves_sequence)
  .execute(pool)
  .await?;

  Ok(result.last_insert_rowid())
}

pub async fn find_opening_by_eco(
  pool: &SqlitePool,
  eco_code: &str,
) -> Result<Option<Opening>, sqlx::Error> {
  let opening = sqlx::query_as::<_, Opening>(
    "SELECT opening_id, name, eco_code, moves_sequence FROM Openings WHERE eco_code = ?"
  )
  .bind(eco_code)
  .fetch_optional(pool)
  .await?;

  Ok(opening)
}

pub async fn upsert_user_opening(
  pool: &SqlitePool,
  user_id: i64,
  opening_id: i64,
  games_played: i64,
  games_completed: i64,
  games_deviated: i64,
  last_played: Option<&str>,
) -> Result<(), sqlx::Error> {
  sqlx::query(
    "INSERT INTO UserOpenings (user_id, opening_id, games_played, games_completed, games_deviated, last_played) VALUES (?, ?, ?, ?, ?, ?)\n      ON CONFLICT(user_id, opening_id) DO UPDATE SET\n        games_played = games_played + excluded.games_played,\n        games_completed = games_completed + excluded.games_completed,\n        games_deviated = games_deviated + excluded.games_deviated,\n        last_played = excluded.last_played"
  )
  .bind(user_id)
  .bind(opening_id)
  .bind(games_played)
  .bind(games_completed)
  .bind(games_deviated)
  .bind(last_played)
  .execute(pool)
  .await?;

  Ok(())
}

// ─── Cognitive Aggregation ─────────────────────────────────────────

#[derive(Serialize, FromRow)]
pub struct ErrorTaxonomyEntry {
  pub error_id: i64,
  pub name: String,
  pub category: String,
  pub description: Option<String>,
}

#[derive(Serialize, FromRow)]
pub struct MemoryRecord {
  pub record_id: i64,
  pub user_id: i64,
  pub error_id: i64,
  pub context: String,
  pub count: i64,
  pub first_seen: String,
  pub last_seen: String,
}

#[derive(Serialize, FromRow)]
pub struct BlindSpot {
  pub error_name: String,
  pub category: String,
  pub description: Option<String>,
  pub context_pattern: String,
  pub occurrence_count: i64,
  pub last_seen_ply: i64,
}

pub async fn get_error_taxonomy(
  pool: &SqlitePool,
) -> Result<Vec<ErrorTaxonomyEntry>, sqlx::Error> {
  sqlx::query_as::<_, ErrorTaxonomyEntry>(
    "SELECT error_id, name, category, description FROM ErrorTaxonomy ORDER BY category, name"
  )
  .fetch_all(pool)
  .await
}

pub async fn detect_blind_spots(
  pool: &SqlitePool,
  user_id: i64,
) -> Result<Vec<BlindSpot>, sqlx::Error> {
  sqlx::query_as::<_, BlindSpot>(
    "SELECT
       et.name AS error_name,
       et.category,
       et.description,
       m.san_notation AS context_pattern,
       CAST(COUNT(*) AS INTEGER) AS occurrence_count,
       CAST(MAX(m.ply) AS INTEGER) AS last_seen_ply
     FROM Games g
     JOIN Moves m ON g.game_id = m.game_id
     JOIN MoveErrors me ON m.move_id = me.move_id
     JOIN ErrorTaxonomy et ON me.error_id = et.error_id
     WHERE g.user_id = ?
       AND g.start_time >= datetime('now', '-30 days')
     GROUP BY me.error_id, m.san_notation
     HAVING COUNT(*) >= 3
     ORDER BY occurrence_count DESC"
  )
  .bind(user_id)
  .fetch_all(pool)
  .await
}

pub async fn upsert_memory_record(
  pool: &SqlitePool,
  user_id: i64,
  error_id: i64,
  context: &str,
) -> Result<(), sqlx::Error> {
  sqlx::query(
    "INSERT INTO MemoryRecords (user_id, error_id, context, count, last_seen)
     VALUES (?, ?, ?, 1, datetime('now'))
     ON CONFLICT(user_id, error_id, context) DO UPDATE SET
       count = count + 1,
       last_seen = excluded.last_seen"
  )
  .bind(user_id)
  .bind(error_id)
  .bind(context)
  .execute(pool)
  .await?;
  Ok(())
}

pub async fn get_memory_records(
  pool: &SqlitePool,
  user_id: i64,
) -> Result<Vec<MemoryRecord>, sqlx::Error> {
  sqlx::query_as::<_, MemoryRecord>(
    "SELECT record_id, user_id, error_id, context, count, first_seen, last_seen
     FROM MemoryRecords WHERE user_id = ?
     ORDER BY count DESC, last_seen DESC"
  )
  .bind(user_id)
  .fetch_all(pool)
  .await
}
