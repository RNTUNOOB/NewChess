use sqlx::{SqlitePool};

pub struct DatabaseService {
  pool: SqlitePool,
}

impl DatabaseService {
  pub fn new(pool: SqlitePool) -> Self {
    Self { pool }
  }

  pub fn pool(&self) -> &SqlitePool {
    &self.pool
  }
}
