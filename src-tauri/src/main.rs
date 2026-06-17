#![cfg_attr(all(not(debug_assertions), target_os = "windows"), windows_subsystem = "windows")]

use tauri::Manager;

mod db;
mod repository;
mod service;
mod theory;

use crate::db::Database;

fn main() {
    let context = tauri::generate_context!();

    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_sql::Builder::new().build())
        .setup(|app| {
            let app_handle = app.handle();
            let database = tauri::async_runtime::block_on(Database::initialize(&app_handle))?;

            let pool = database.pool().clone();
            tauri::async_runtime::block_on(theory::init_theory_store(&pool))
                .map_err(|e| anyhow::anyhow!("failed to initialize theory store: {}", e))?;

            app.manage(database);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            create_user,
            get_user_by_username,
            create_opening,
            find_opening_by_eco,
            find_deepest_opening_match,
            get_error_taxonomy,
            detect_blind_spots,
            upsert_memory_record,
            get_memory_records,
            init_theory_store_cmd,
            index_theory_chunk,
            query_theory_cmd,
            delete_theory_chunks_cmd,
            count_theory_chunks_cmd,
        ])
        .run(context)
        .expect("error while running tauri application");
}

#[tauri::command]
async fn create_user(app_handle: tauri::AppHandle, username: String, rating: Option<i64>) -> Result<i64, String> {
    let database = app_handle.state::<Database>();
    let pool = database.pool();
    repository::create_user(pool, &username, rating)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn get_user_by_username(app_handle: tauri::AppHandle, username: String) -> Result<Option<repository::User>, String> {
    let database = app_handle.state::<Database>();
    repository::get_user_by_username(database.pool(), &username)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn create_opening(app_handle: tauri::AppHandle, name: String, eco_code: Option<String>, moves_sequence: String) -> Result<i64, String> {
    let database = app_handle.state::<Database>();
    repository::create_opening(database.pool(), &name, eco_code.as_deref(), &moves_sequence)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn find_opening_by_eco(app_handle: tauri::AppHandle, eco_code: String) -> Result<Option<repository::Opening>, String> {
    let database = app_handle.state::<Database>();
    repository::find_opening_by_eco(database.pool(), &eco_code)
        .await
        .map_err(|e| e.to_string())
}

// ─── Opening Recognition ───────────────────────────────────────────

#[tauri::command]
async fn find_deepest_opening_match(app_handle: tauri::AppHandle, moves_sequence: String) -> Result<Option<repository::OpeningMatch>, String> {
    let database = app_handle.state::<Database>();
    repository::find_deepest_opening_match(database.pool(), &moves_sequence)
        .await
        .map_err(|e| e.to_string())
}

// ─── Cognitive Aggregation ─────────────────────────────────────────

#[tauri::command]
async fn get_error_taxonomy(app_handle: tauri::AppHandle) -> Result<Vec<repository::ErrorTaxonomyEntry>, String> {
    let database = app_handle.state::<Database>();
    repository::get_error_taxonomy(database.pool())
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn detect_blind_spots(app_handle: tauri::AppHandle, user_id: i64) -> Result<Vec<repository::BlindSpot>, String> {
    let database = app_handle.state::<Database>();
    repository::detect_blind_spots(database.pool(), user_id)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn upsert_memory_record(app_handle: tauri::AppHandle, user_id: i64, error_id: i64, context: String) -> Result<(), String> {
    let database = app_handle.state::<Database>();
    repository::upsert_memory_record(database.pool(), user_id, error_id, &context)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn get_memory_records(app_handle: tauri::AppHandle, user_id: i64) -> Result<Vec<repository::MemoryRecord>, String> {
    let database = app_handle.state::<Database>();
    repository::get_memory_records(database.pool(), user_id)
        .await
        .map_err(|e| e.to_string())
}

// ─── Theory Store (RAG) ────────────────────────────────────────────

#[tauri::command]
async fn init_theory_store_cmd(app_handle: tauri::AppHandle) -> Result<(), String> {
    let database = app_handle.state::<Database>();
    theory::init_theory_store(database.pool()).await
}

#[tauri::command]
async fn index_theory_chunk(
    app_handle: tauri::AppHandle,
    eco_code: Option<String>,
    opening_name: Option<String>,
    concept_tag: Option<String>,
    move_range_start: Option<i64>,
    move_range_end: Option<i64>,
    text: String,
    embedding_json: String,
) -> Result<i64, String> {
    let database = app_handle.state::<Database>();
    theory::insert_theory_chunk(
        database.pool(),
        eco_code.as_deref(),
        opening_name.as_deref(),
        concept_tag.as_deref(),
        move_range_start,
        move_range_end,
        &text,
        &embedding_json,
    )
    .await
}

#[tauri::command]
async fn query_theory_cmd(
    app_handle: tauri::AppHandle,
    embedding_json: String,
    eco_filter: Option<String>,
    top_k: Option<i64>,
) -> Result<Vec<theory::TheoryChunk>, String> {
    let database = app_handle.state::<Database>();
    theory::query_theory(
        database.pool(),
        &embedding_json,
        eco_filter.as_deref(),
        top_k.unwrap_or(3),
    )
    .await
}

#[tauri::command]
async fn delete_theory_chunks_cmd(app_handle: tauri::AppHandle, chunk_ids: Vec<i64>) -> Result<(), String> {
    let database = app_handle.state::<Database>();
    theory::delete_theory_chunks(database.pool(), &chunk_ids).await
}

#[tauri::command]
async fn count_theory_chunks_cmd(app_handle: tauri::AppHandle) -> Result<i64, String> {
    let database = app_handle.state::<Database>();
    theory::count_theory_chunks(database.pool()).await
}
