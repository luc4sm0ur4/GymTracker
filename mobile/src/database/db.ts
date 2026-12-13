import { openDatabaseSync, SQLiteDatabase } from 'expo-sqlite';
import { DEFAULT_EXERCISES } from '../data/defaultExercises';

export const db: SQLiteDatabase = openDatabaseSync('gymtracker_v2.db');

const CURRENT_DB_VERSION = 3;

/**
 * Sincroniza o catálogo padrão de exercícios dentro de uma transação já aberta.
 * Não abre transação própria para evitar transações aninhadas no SQLite.
 */
export const syncDefaultExercisesInCurrentTx = (): number => {
  const existingRows = db.getAllSync<{
    id: number;
    name: string;
    instructions: string | null;
    is_custom: number | null;
  }>('SELECT id, name, instructions, is_custom FROM exercises;');

  const existingByName = new Map<
    string,
    { id: number; instructions: string | null; is_custom: number | null }
  >();

  for (const row of existingRows) {
    existingByName.set(row.name.trim().toLowerCase(), row);
  }

  let insertedCount = 0;

  for (const item of DEFAULT_EXERCISES) {
    const normalizedKey = item.name.trim().toLowerCase();
    const existing = existingByName.get(normalizedKey);

    if (!existing) {
      db.runSync(
        `INSERT INTO exercises (name, category, equipment, target_muscle, instructions, is_custom)
         VALUES (?, ?, ?, ?, ?, 0);`,
        [item.name, item.category, item.equipment, item.target_muscle, item.instructions]
      );
      insertedCount++;
    } else if (
      existing.is_custom === 0 ||
      !existing.instructions ||
      existing.instructions.trim() === ''
    ) {
      db.runSync(
        `UPDATE exercises
         SET category = ?, equipment = ?, target_muscle = ?, instructions = ?
         WHERE id = ?;`,
        [
          item.category,
          item.equipment,
          item.target_muscle,
          item.instructions,
          existing.id,
        ]
      );
    }
  }

  return insertedCount;
};

/**
 * Sincronização idempotente do catálogo padrão com transação própria.
 */
export const syncDefaultExercisesCatalog = (): number => {
  let inserted = 0;
  db.withTransactionSync(() => {
    inserted = syncDefaultExercisesInCurrentTx();
  });
  return inserted;
};

/**
 * Migra preferências do banco legado `gymtracker.db` para `gymtracker_v2.db`
 * caso `user_settings` ainda esteja vazio no banco unificado.
 */
const migrateLegacySettingsIfNeeded = () => {
  try {
    const existing = db.getFirstSync<{ id: number }>(
      'SELECT id FROM user_settings WHERE id = 1;'
    );
    if (existing) return;

    const legacyDb = openDatabaseSync('gymtracker.db');
    const legacyTable = legacyDb.getFirstSync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='user_settings';"
    );

    if (!legacyTable) return;

    const legacyRow = legacyDb.getFirstSync<any>(
      'SELECT * FROM user_settings WHERE id = 1;'
    );

    if (legacyRow) {
      db.runSync(
        `INSERT OR IGNORE INTO user_settings (
          id, athlete_name, weekly_goal, default_rest_seconds,
          auto_start_rest_timer, sound_alert_enabled, vibration_alert_enabled,
          weight_unit, one_rm_formula, language
        ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          String(legacyRow.athlete_name || 'Atleta'),
          Number(legacyRow.weekly_goal) || 4,
          Number(legacyRow.default_rest_seconds) || 60,
          legacyRow.auto_start_rest_timer ? 1 : 0,
          legacyRow.sound_alert_enabled ? 1 : 0,
          legacyRow.vibration_alert_enabled ? 1 : 0,
          legacyRow.weight_unit === 'lb' ? 'lb' : 'kg',
          legacyRow.one_rm_formula === 'brzycki' || legacyRow.one_rm_formula === 'lander'
            ? legacyRow.one_rm_formula
            : 'epley',
          String(legacyRow.language || 'pt-BR'),
        ]
      );
      console.log('LOG: Preferências migradas do banco legado gymtracker.db com sucesso.');
    }
  } catch (error) {
    console.warn('LOG: Nenhuma preferência legada para migrar ou banco legado ausente:', error);
  }
};

export const initDatabase = () => {
  try {
    db.execSync(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;
    `);

    const versionRow = db.getFirstSync<{ user_version: number }>('PRAGMA user_version;');
    let currentVersion = versionRow?.user_version ?? 0;

    // Migração v0 -> v1: Schema base completo + colunas evolutivas + catálogo inicial
    if (currentVersion < 1) {
      db.withTransactionSync(() => {
        db.execSync(`
          CREATE TABLE IF NOT EXISTS exercises (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            equipment TEXT DEFAULT 'Livre',
            target_muscle TEXT DEFAULT '',
            instructions TEXT DEFAULT '',
            gif_url TEXT DEFAULT NULL,
            is_custom INTEGER DEFAULT 0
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
            set_type TEXT DEFAULT 'normal',
            FOREIGN KEY (session_id) REFERENCES workout_sessions(id) ON DELETE CASCADE
          );

          CREATE TABLE IF NOT EXISTS body_weight_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            date TEXT NOT NULL,
            weight_kg REAL NOT NULL,
            notes TEXT DEFAULT ''
          );

          CREATE TABLE IF NOT EXISTS user_settings (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            athlete_name TEXT NOT NULL DEFAULT 'Atleta',
            weekly_goal INTEGER NOT NULL DEFAULT 4,
            default_rest_seconds INTEGER NOT NULL DEFAULT 60,
            auto_start_rest_timer INTEGER NOT NULL DEFAULT 1,
            sound_alert_enabled INTEGER NOT NULL DEFAULT 1,
            vibration_alert_enabled INTEGER NOT NULL DEFAULT 1,
            weight_unit TEXT NOT NULL DEFAULT 'kg',
            one_rm_formula TEXT NOT NULL DEFAULT 'epley',
            language TEXT NOT NULL DEFAULT 'pt-BR'
          );

          CREATE TABLE IF NOT EXISTS active_workout_draft (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            routine_id INTEGER,
            routine_name TEXT NOT NULL,
            started_at_ms INTEGER NOT NULL,
            draft_json TEXT NOT NULL,
            updated_at TEXT NOT NULL
          );
        `);

        // Garante colunas adicionais caso o usuário viesse de uma versão anterior de gymtracker_v2.db
        const exCols = new Set(
          db.getAllSync<{ name: string }>('PRAGMA table_info(exercises);').map((c) => c.name)
        );
        if (!exCols.has('equipment')) {
          db.execSync(`ALTER TABLE exercises ADD COLUMN equipment TEXT DEFAULT 'Livre';`);
        }
        if (!exCols.has('target_muscle')) {
          db.execSync(`ALTER TABLE exercises ADD COLUMN target_muscle TEXT DEFAULT '';`);
        }
        if (!exCols.has('instructions')) {
          db.execSync(`ALTER TABLE exercises ADD COLUMN instructions TEXT DEFAULT '';`);
        }
        if (!exCols.has('gif_url')) {
          db.execSync(`ALTER TABLE exercises ADD COLUMN gif_url TEXT DEFAULT NULL;`);
        }
        if (!exCols.has('is_custom')) {
          db.execSync(`ALTER TABLE exercises ADD COLUMN is_custom INTEGER DEFAULT 0;`);
        }

        const logCols = new Set(
          db.getAllSync<{ name: string }>('PRAGMA table_info(exercise_logs);').map((c) => c.name)
        );
        if (!logCols.has('set_type')) {
          db.execSync(`ALTER TABLE exercise_logs ADD COLUMN set_type TEXT DEFAULT 'normal';`);
        }

        syncDefaultExercisesInCurrentTx();
        db.execSync('PRAGMA user_version = 1;');
      });

      migrateLegacySettingsIfNeeded();
      currentVersion = 1;
    }

    // Migração v1 -> v2: Índices para eliminar gargalos em consultas e progressão
    if (currentVersion < 2) {
      db.withTransactionSync(() => {
        db.execSync(`
          CREATE INDEX IF NOT EXISTS idx_routine_exercises_routine
            ON routine_exercises(routine_id, order_index);
          CREATE INDEX IF NOT EXISTS idx_routine_exercises_exercise
            ON routine_exercises(exercise_id);
          CREATE INDEX IF NOT EXISTS idx_exercise_logs_session
            ON exercise_logs(session_id, set_number);
          CREATE INDEX IF NOT EXISTS idx_exercise_logs_exercise
            ON exercise_logs(exercise_id);
          CREATE INDEX IF NOT EXISTS idx_workout_sessions_start
            ON workout_sessions(start_time);
          CREATE INDEX IF NOT EXISTS idx_body_weight_logs_date
            ON body_weight_logs(date);
          PRAGMA user_version = 2;
        `);
      });
      currentVersion = 2;
    }

    // Migração v2 -> v3: Tabela de rascunho ativo do treino em andamento
    if (currentVersion < 3) {
      db.withTransactionSync(() => {
        db.execSync(`
          CREATE TABLE IF NOT EXISTS active_workout_draft (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            routine_id INTEGER,
            routine_name TEXT NOT NULL,
            started_at_ms INTEGER NOT NULL,
            draft_json TEXT NOT NULL,
            updated_at TEXT NOT NULL
          );
          PRAGMA user_version = ${CURRENT_DB_VERSION};
        `);
      });
      currentVersion = CURRENT_DB_VERSION;
    }

    // Sincroniza eventuais novos exercícios padrão em atualizações futuras do app
    syncDefaultExercisesCatalog();
  } catch (error) {
    console.error('LOG: Erro ao inicializar tabelas no SQLite:', error);
    throw error;
  }
};

export const resetDatabase = () => {
  try {
    db.withTransactionSync(() => {
      db.execSync(`
        DROP TABLE IF EXISTS active_workout_draft;
        DROP TABLE IF EXISTS body_weight_logs;
        DROP TABLE IF EXISTS exercise_logs;
        DROP TABLE IF EXISTS workout_sessions;
        DROP TABLE IF EXISTS routine_exercises;
        DROP TABLE IF EXISTS workout_routines;
        DROP TABLE IF EXISTS exercises;
        DROP TABLE IF EXISTS user_settings;
        PRAGMA user_version = 0;
      `);
    });
    initDatabase();
    console.log('LOG: Banco de dados resetado e reestruturado com sucesso!');
  } catch (error) {
    console.error('LOG: Erro ao resetar banco:', error);
  }
};