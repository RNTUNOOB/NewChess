// Prevents additional console window on Windows in release
#![cfg_attr(all(not(debug_assertions), target_os = "windows"), windows_subsystem = "windows")]

use std::path::PathBuf;
use tauri::Manager;

mod db;
mod repository;
mod service;

use crate::db::Database;
use crate::service::DatabaseService;

fn main() {
    let mut context = tauri::generate_context!();

    tauri::Builder::default()
        .plugin(tauri_plugin_sql::Builder::new().build())
        .setup(|app| {
            let app_handle = app.handle();
            let database = tauri::async_runtime::block_on(Database::initialize(&app_handle))
                .map_err(|e| tauri::api::Error::Setup(Box::new(e)))?;
            app.manage(database);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_stockfish_path,
            analyze_position,
            create_user,
            get_user_by_username,
            create_opening,
            find_opening_by_eco,
        ])
        .run(context)
        .expect("error while running tauri application");
}

#[tauri::command]
async fn get_stockfish_path(app_handle: tauri::AppHandle) -> Result<String, String> {
    let resource_dir = app_handle.path().resource_dir().map_err(|e| e.to_string())?;
    let stockfish_path = resource_dir.join("engine/Stockfish/src/stockfish");
    if stockfish_path.exists() {
        return Ok(stockfish_path.to_string_lossy().to_string());
    }

    let local_path = std::env::current_dir()
        .map_err(|e| e.to_string())?
        .join("engine/Stockfish/src/stockfish");

    if local_path.exists() {
        return Ok(local_path.to_string_lossy().to_string());
    }

    Err("Stockfish binary not found".into())
}

#[tauri::command]
async fn analyze_position(fen: String, depth: i32) -> Result<String, String> {
    Ok(format!("info depth {} seldepth {} multipv 1 score cp 0 pv {fen}", depth))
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
