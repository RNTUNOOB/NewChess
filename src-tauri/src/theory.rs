use serde::Serialize;
use sqlx::{FromRow, SqlitePool};

#[derive(Serialize, FromRow, Debug)]
pub struct TheoryChunk {
    pub chunk_id: i64,
    pub eco_code: Option<String>,
    pub opening_name: Option<String>,
    pub concept_tag: Option<String>,
    pub move_range_start: Option<i64>,
    pub move_range_end: Option<i64>,
    pub text: String,
    pub distance: Option<f64>,
}

fn cosine_similarity(a: &[f32], b: &[f32]) -> f64 {
    let dot: f32 = a.iter().zip(b.iter()).map(|(x, y)| x * y).sum();
    let norm_a: f32 = a.iter().map(|x| x * x).sum::<f32>().sqrt();
    let norm_b: f32 = b.iter().map(|x| x * x).sum::<f32>().sqrt();
    (dot / (norm_a * norm_b)) as f64
}

fn parse_embedding(json: &str) -> Result<Vec<f32>, String> {
    serde_json::from_str::<Vec<f32>>(json).map_err(|e| e.to_string())
}

pub async fn init_theory_store(pool: &SqlitePool) -> Result<(), String> {
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS TheoryChunks (
            chunk_id INTEGER PRIMARY KEY AUTOINCREMENT,
            eco_code TEXT,
            opening_name TEXT,
            concept_tag TEXT,
            move_range_start INTEGER,
            move_range_end INTEGER,
            text TEXT NOT NULL
        )",
    )
    .execute(pool)
    .await
    .map_err(|e| e.to_string())?;

    sqlx::query(
        "CREATE INDEX IF NOT EXISTS idx_theorychunks_eco ON TheoryChunks(eco_code)",
    )
    .execute(pool)
    .await
    .map_err(|e| e.to_string())?;

    sqlx::query(
        "CREATE INDEX IF NOT EXISTS idx_theorychunks_concept ON TheoryChunks(concept_tag)",
    )
    .execute(pool)
    .await
    .map_err(|e| e.to_string())?;

    sqlx::query(
        "CREATE INDEX IF NOT EXISTS idx_theorychunks_opening ON TheoryChunks(opening_name)",
    )
    .execute(pool)
    .await
    .map_err(|e| e.to_string())?;

    sqlx::query(
        "CREATE TABLE IF NOT EXISTS TheoryVectors (
            chunk_id INTEGER PRIMARY KEY,
            embedding TEXT NOT NULL,
            FOREIGN KEY (chunk_id) REFERENCES TheoryChunks(chunk_id) ON DELETE CASCADE
        )",
    )
    .execute(pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

pub async fn insert_theory_chunk(
    pool: &SqlitePool,
    eco_code: Option<&str>,
    opening_name: Option<&str>,
    concept_tag: Option<&str>,
    move_range_start: Option<i64>,
    move_range_end: Option<i64>,
    text: &str,
    embedding_json: &str,
) -> Result<i64, String> {
    let chunk_id: i64 = sqlx::query_scalar(
        "INSERT INTO TheoryChunks (eco_code, opening_name, concept_tag, move_range_start, move_range_end, text)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6)
         RETURNING chunk_id",
    )
    .bind(eco_code)
    .bind(opening_name)
    .bind(concept_tag)
    .bind(move_range_start)
    .bind(move_range_end)
    .bind(text)
    .fetch_one(pool)
    .await
    .map_err(|e| e.to_string())?;

    sqlx::query("INSERT INTO TheoryVectors (chunk_id, embedding) VALUES (?1, ?2)")
        .bind(chunk_id)
        .bind(embedding_json)
        .execute(pool)
        .await
        .map_err(|e| e.to_string())?;

    Ok(chunk_id)
}

pub async fn query_theory(
    pool: &SqlitePool,
    query_embedding_json: &str,
    eco_filter: Option<&str>,
    top_k: i64,
) -> Result<Vec<TheoryChunk>, String> {
    let query_vec = parse_embedding(query_embedding_json)?;

    let rows = if let Some(eco) = eco_filter {
        let pattern = format!("{}%", eco);
        sqlx::query_as::<_, TheoryChunk>(
            "SELECT tc.chunk_id, tc.eco_code, tc.opening_name, tc.concept_tag,
                    tc.move_range_start, tc.move_range_end, tc.text,
                    NULL AS distance
             FROM TheoryChunks tc
             JOIN TheoryVectors tv ON tc.chunk_id = tv.chunk_id
             WHERE tc.eco_code LIKE ?1",
        )
        .bind(&pattern)
        .fetch_all(pool)
        .await
        .map_err(|e| e.to_string())?
    } else {
        sqlx::query_as::<_, TheoryChunk>(
            "SELECT tc.chunk_id, tc.eco_code, tc.opening_name, tc.concept_tag,
                    tc.move_range_start, tc.move_range_end, tc.text,
                    NULL AS distance
             FROM TheoryChunks tc
             JOIN TheoryVectors tv ON tc.chunk_id = tv.chunk_id",
        )
        .fetch_all(pool)
        .await
        .map_err(|e| e.to_string())?
    };

    if rows.is_empty() {
        return Ok(Vec::new());
    }

    let mut with_distances: Vec<(f64, TheoryChunk)> = Vec::with_capacity(rows.len());

    for row in rows {
        let embedding: String = sqlx::query_scalar("SELECT embedding FROM TheoryVectors WHERE chunk_id = ?1")
            .bind(row.chunk_id)
            .fetch_one(pool)
            .await
            .map_err(|e| e.to_string())?;

        let vec = parse_embedding(&embedding)?;
        let dist = 1.0 - cosine_similarity(&query_vec, &vec);

        with_distances.push((dist, TheoryChunk {
            distance: Some(dist),
            ..row
        }));
    }

    with_distances.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap_or(std::cmp::Ordering::Equal));

    Ok(with_distances.into_iter().take(top_k as usize).map(|(_, chunk)| chunk).collect())
}

pub async fn delete_theory_chunks(pool: &SqlitePool, chunk_ids: &[i64]) -> Result<(), String> {
    for &id in chunk_ids {
        sqlx::query("DELETE FROM TheoryVectors WHERE chunk_id = ?1")
            .bind(id)
            .execute(pool)
            .await
            .map_err(|e| e.to_string())?;

        sqlx::query("DELETE FROM TheoryChunks WHERE chunk_id = ?1")
            .bind(id)
            .execute(pool)
            .await
            .map_err(|e| e.to_string())?;
    }

    Ok(())
}

pub async fn count_theory_chunks(pool: &SqlitePool) -> Result<i64, String> {
    sqlx::query_scalar("SELECT COUNT(*) FROM TheoryChunks")
        .fetch_one(pool)
        .await
        .map_err(|e| e.to_string())
}
