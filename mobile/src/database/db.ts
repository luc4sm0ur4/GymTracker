import { openDatabaseSync, SQLiteDatabase } from 'expo-sqlite';

export const db: SQLiteDatabase = openDatabaseSync('gymtracker_v2.db');

export const initDatabase = () => {
  try {
    db.execSync(`
      PRAGMA foreign_keys = ON;

      CREATE TABLE IF NOT EXISTS exercises (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        category TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS workout_routines (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT
      );

      CREATE TABLE IF NOT EXISTS routine_exercises (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        routine_id INTEGER NOT NULL,
        exercise_id INTEGER NOT NULL,
        target_sets INTEGER DEFAULT 3,
        target_reps TEXT DEFAULT '10',
        rest_time_seconds INTEGER DEFAULT 60,
        order_index INTEGER DEFAULT 1,
        FOREIGN KEY (routine_id) REFERENCES workout_routines(id) ON DELETE CASCADE,
        FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS workout_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        routine_id INTEGER,
        routine_name TEXT,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        FOREIGN KEY (routine_id) REFERENCES workout_routines(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS exercise_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id INTEGER NOT NULL,
        exercise_id INTEGER NOT NULL,
        exercise_name TEXT NOT NULL,
        set_number INTEGER NOT NULL,
        reps_completed INTEGER NOT NULL,
        weight_kg REAL DEFAULT 0.0,
        FOREIGN KEY (session_id) REFERENCES workout_sessions(id) ON DELETE CASCADE
      );
    `);

    // Inserção inicial dos exercícios padrão se tabela estiver vazia
    const count = db.getFirstSync<{ total: number }>('SELECT COUNT(*) as total FROM exercises;');
    if (!count || count.total === 0) {
      db.execSync(`
        INSERT INTO exercises (name, category) VALUES 
          ('Supino Reto', 'Peito'),
          ('Supino Inclinado Máquina', 'Peito'),
          ('Puxada Alta', 'Costas'),
          ('Remada Curvada', 'Costas'),
          ('Agachamento Livre', 'Pernas'),
          ('Leg Press 45°', 'Pernas'),
          ('Elevação Lateral', 'Ombros'),
          ('Rosca Direta', 'Bíceps'),
          ('Tríceps Corda', 'Tríceps');
      `);
      console.log("LOG: Exercícios padrão cadastrados com sucesso!");
    }
  } catch (error) {
    console.error("LOG: Erro ao inicializar tabelas no SQLite:", error);
  }
};

export const resetDatabase = () => {
  try {
    db.execSync(`
      DROP TABLE IF EXISTS exercise_logs;
      DROP TABLE IF EXISTS workout_sessions;
      DROP TABLE IF EXISTS routine_exercises;
      DROP TABLE IF EXISTS workout_routines;
      DROP TABLE IF EXISTS exercises;
    `);
    initDatabase();
    console.log("LOG: Banco de dados resetado e reestruturado com sucesso!");
  } catch (error) {
    console.error("LOG: Erro ao resetar banco:", error);
  }
};