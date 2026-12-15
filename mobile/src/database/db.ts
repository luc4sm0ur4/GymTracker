import { openDatabaseSync, SQLiteDatabase } from 'expo-sqlite';
import { DEFAULT_EXERCISES } from '../data/defaultExercises';

export const DATABASE_FILE_NAME = 'gymtracker_v2.db';
export const db: SQLiteDatabase = openDatabaseSync(DATABASE_FILE_NAME);

export const CURRENT_DB_VERSION = 4;
export const CATALOG_VERSION = 1;

/**
 * Gera um identificador estável (slug) a partir do nome original do exercício no catálogo.
 */
export const toCatalogKey = (name: string): string =>
  name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

interface ExistingExerciseSyncRow {
  id: number;
  name: string;
  instructions: string | null;
  is_custom: number | null;
  catalog_key: string | null;
  user_modified: number | null;
}

/**
 * Sincroniza o catálogo padrão de exercícios dentro de uma transação já aberta.
 * - Casa exercícios por `catalog_key` (com fallback por nome para registros legados sem chave).
 * - Nunca sobrescreve exercícios editados pelo usuário (`user_modified = 1`).
 */
export const syncDefaultExercisesInCurrentTx = (): number => {
  const existingRows = db.getAllSync<ExistingExerciseSyncRow>(
    'SELECT id, name, instructions, is_custom, catalog_key, user_modified FROM exercises;'
  );

  const existingByCatalogKey = new Map<string, ExistingExerciseSyncRow>();
  const existingUnkeyedByName = new Map<string, ExistingExerciseSyncRow>();

  for (const row of existingRows) {
    if (row.catalog_key && row.catalog_key.trim().length > 0) {
      existingByCatalogKey.set(row.catalog_key.trim(), row);
    } else {
      existingUnkeyedByName.set(row.name.trim().toLowerCase(), row);
    }
  }

  let insertedCount = 0;

  for (const item of DEFAULT_EXERCISES) {
    const catalogKey = toCatalogKey(item.name);
    const normalizedName = item.name.trim().toLowerCase();

    const existing =
      existingByCatalogKey.get(catalogKey) ?? existingUnkeyedByName.get(normalizedName);

    if (!existing) {
      db.runSync(
        `INSERT INTO exercises (
          name, category, equipment, target_muscle, instructions, is_custom, catalog_key, user_modified
        ) VALUES (?, ?, ?, ?, ?, 0, ?, 0);`,
        [
          item.name,
          item.category,
          item.equipment,
          item.target_muscle,
          item.instructions,
          catalogKey,
        ]
      );
      insertedCount++;
      continue;
    }

    // Nunca sobrescreve edições feitas pelo usuário; apenas vincula catalog_key se ausente
    if (existing.user_modified === 1) {
      if (!existing.catalog_key && (existing.is_custom ?? 0) === 0) {
        db.runSync('UPDATE exercises SET catalog_key = ? WHERE id = ?;', [
          catalogKey,
          existing.id,
        ]);
      }
      continue;
    }

    if (
      (existing.is_custom ?? 0) === 0 ||
      !existing.instructions ||
      existing.instructions.trim() === ''
    ) {
      db.runSync(
        `UPDATE exercises
         SET catalog_key = ?, category = ?, equipment = ?, target_muscle = ?, instructions = ?
         WHERE id = ?;`,
        [
          catalogKey,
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
    db.execSync(`
      CREATE TABLE IF NOT EXISTS app_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);
    db.runSync(
      `INSERT INTO app_meta (key, value) VALUES ('catalog_version', ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value;`,
      [String(CATALOG_VERSION)]
    );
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

    const legacyRow = legacyDb.getFirstSync<Record<string, unknown>>(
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
    }
  } catch {
    // Banco legado ausente ou sem preferências — segue normalmente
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

    // Migração v0 -> v1: Schema base completo + colunas evolutivas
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
            is_custom INTEGER DEFAULT 0,
            catalog_key TEXT DEFAULT NULL,
            user_modified INTEGER DEFAULT 0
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

          CREATE TABLE IF NOT EXISTS app_meta (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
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
        if (!exCols.has('catalog_key')) {
          db.execSync(`ALTER TABLE exercises ADD COLUMN catalog_key TEXT DEFAULT NULL;`);
        }
        if (!exCols.has('user_modified')) {
          db.execSync(`ALTER TABLE exercises ADD COLUMN user_modified INTEGER DEFAULT 0;`);
        }

        const logCols = new Set(
          db
            .getAllSync<{ name: string }>('PRAGMA table_info(exercise_logs);')
            .map((c) => c.name)
        );
        if (!logCols.has('set_type')) {
          db.execSync(`ALTER TABLE exercise_logs ADD COLUMN set_type TEXT DEFAULT 'normal';`);
        }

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
          PRAGMA user_version = 3;
        `);
      });
      currentVersion = 3;
    }

    // Migração v3 -> v4: Identificador estável de catálogo (catalog_key), flag user_modified e app_meta
    if (currentVersion < 4) {
      db.withTransactionSync(() => {
        const exCols = new Set(
          db.getAllSync<{ name: string }>('PRAGMA table_info(exercises);').map((c) => c.name)
        );
        if (!exCols.has('catalog_key')) {
          db.execSync(`ALTER TABLE exercises ADD COLUMN catalog_key TEXT DEFAULT NULL;`);
        }
        if (!exCols.has('user_modified')) {
          db.execSync(`ALTER TABLE exercises ADD COLUMN user_modified INTEGER DEFAULT 0;`);
        }

        db.execSync(`
          CREATE TABLE IF NOT EXISTS app_meta (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
          );
          CREATE INDEX IF NOT EXISTS idx_exercises_catalog_key
            ON exercises(catalog_key);
        `);

        // Preenche catalog_key dos exercícios padrão (is_custom = 0) existentes casando pelo nome atual
        const keyByName = new Map<string, string>();
        for (const item of DEFAULT_EXERCISES) {
          keyByName.set(item.name.trim().toLowerCase(), toCatalogKey(item.name));
        }

        const unkeyedDefaults = db.getAllSync<{ id: number; name: string }>(
          `SELECT id, name FROM exercises
           WHERE COALESCE(is_custom, 0) = 0
             AND (catalog_key IS NULL OR TRIM(catalog_key) = '');`
        );

        for (const row of unkeyedDefaults) {
          const matchedKey = keyByName.get(row.name.trim().toLowerCase());
          if (matchedKey) {
            db.runSync('UPDATE exercises SET catalog_key = ? WHERE id = ?;', [
              matchedKey,
              row.id,
            ]);
          }
        }

        db.execSync(`PRAGMA user_version = ${CURRENT_DB_VERSION};`);
      });
      currentVersion = CURRENT_DB_VERSION;
    }

    // Sincroniza o catálogo padrão somente na primeira execução ou quando CATALOG_VERSION subir
    const metaRow = db.getFirstSync<{ value: string }>(
      "SELECT value FROM app_meta WHERE key = 'catalog_version';"
    );
    const persistedCatalogVersion = metaRow ? Number(metaRow.value) || 0 : 0;

    if (persistedCatalogVersion < CATALOG_VERSION) {
      db.withTransactionSync(() => {
        syncDefaultExercisesInCurrentTx();
        db.runSync(
          `INSERT INTO app_meta (key, value) VALUES ('catalog_version', ?)
           ON CONFLICT(key) DO UPDATE SET value = excluded.value;`,
          [String(CATALOG_VERSION)]
        );
      });
    }
  } catch (error) {
    console.error('LOG: Erro ao inicializar tabelas no SQLite:', error);
    throw error;
  }
};

export const resetDatabase = () => {
  try {
    db.withTransactionSync(() => {
      db.execSync(`
        DROP TABLE IF EXISTS app_meta;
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
  } catch (error) {
    console.error('LOG: Erro ao resetar banco:', error);
  }
};
