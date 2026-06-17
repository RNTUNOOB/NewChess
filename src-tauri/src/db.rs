use anyhow::Context;
use sqlx::{
    sqlite::{SqliteConnectOptions, SqlitePoolOptions},
    SqlitePool,
};
use std::str::FromStr;
use tauri::{AppHandle, Manager};

pub struct Database {
    pool: SqlitePool,
}

impl Database {
    pub async fn initialize(app_handle: &AppHandle) -> anyhow::Result<Self> {
        let data_dir = app_handle
            .path()
            .app_data_dir()
            .or_else(|_| app_handle.path().resource_dir())
            .or_else(|_| std::env::current_dir().map_err(anyhow::Error::from))
            .context("failed to resolve application data directory")?;

        std::fs::create_dir_all(&data_dir)
            .with_context(|| format!("failed to create database directory: {}", data_dir.display()))?;

        let db_path = data_dir.join("chess_trainer.db");
        let db_url = format!("sqlite://{}", db_path.display());

        let connect_opts = SqliteConnectOptions::from_str(&db_url)
            .context("failed to parse SQLite connection URL")?
            .create_if_missing(true);

        let pool = SqlitePoolOptions::new()
            .max_connections(5)
            .connect_with(connect_opts)
            .await
            .context("failed to connect to SQLite database")?;

        sqlx::migrate!("../migrations")
            .run(&pool)
            .await
            .context("failed to run database migrations")?;

        Ok(Self { pool })
    }

    pub fn pool(&self) -> &SqlitePool {
        &self.pool
    }
}
