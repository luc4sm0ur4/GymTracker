// Adiciona tipos do Jest para evitar erro de tipos
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import {
  openMemoryDatabaseSync,
  resetAllMemoryDatabases,
} from './helpers/sqliteMemoryAdapter';
import { db, initDatabase, CURRENT_DB_VERSION, CATALOG_VERSION } from '../database/db';
import { DEFAULT_EXERCISES } from '../data/defaultExercises';
import { localDbService } from '../services/localDbService';
import { settingsService } from '../services/settingsService';

jest.mock('expo-sqlite', () => ({
  openDatabaseSync: (name: string) => openMemoryDatabaseSync(name),
}));

describe('Migrações de banco de dados (SQLite real em memória)', () => {
  beforeEach(() => {
    resetAllMemoryDatabases();
    settingsService.invalidateCache();
  });

  it('migra um banco vazio até a versão atual e popula o catálogo padrão com catalog_key', () => {
    initDatabase();

    const versionRow = db.getFirstSync<{ user_version: number }>('PRAGMA user_version;');
    expect(versionRow?.user_version).toBe(CURRENT_DB_VERSION);

    const metaRow = db.getFirstSync<{ value: string }>(
      "SELECT value FROM app_meta WHERE key = 'catalog_version';"
    );
    expect(Number(metaRow?.value)).toBe(CATALOG_VERSION);

    const exercises = localDbService.getExercises();
    expect(exercises.length).toBe(DEFAULT_EXERCISES.length);
    expect(exercises.every((e) => Boolean(e.catalog_key))).toBe(true);
  });

  it('é idempotente ao executar initDatabase() múltiplas vezes', () => {
    initDatabase();
    const countAfterFirstBoot = localDbService.getExercises().length;

    initDatabase();
    const countAfterSecondBoot = localDbService.getExercises().length;

    expect(countAfterSecondBoot).toBe(countAfterFirstBoot);
  });

  it('migra banco antigo original (sem set_type, sem body_weight_logs, sem user_settings) preservando todos os dados', () => {
    // Fixture do schema original pré-v1
    db.execSync(`
      CREATE TABLE exercises (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        category TEXT NOT NULL
      );
      CREATE TABLE workout_routines (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT
      );
      CREATE TABLE routine_exercises (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        routine_id INTEGER NOT NULL,
        exercise_id INTEGER NOT NULL,
        target_sets INTEGER DEFAULT 3,
        target_reps TEXT DEFAULT '10',
        rest_time_seconds INTEGER DEFAULT 60,
        order_index INTEGER DEFAULT 1
      );
      CREATE TABLE workout_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        routine_id INTEGER,
        routine_name TEXT,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL
      );
      CREATE TABLE exercise_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id INTEGER NOT NULL,
        exercise_id INTEGER NOT NULL,
        exercise_name TEXT NOT NULL,
        set_number INTEGER NOT NULL,
        reps_completed INTEGER NOT NULL,
        weight_kg REAL DEFAULT 0.0
      );
    `);

    db.runSync(
      "INSERT INTO exercises (id, name, category) VALUES (1, 'Supino Reto', 'Peito');"
    );
    db.runSync(
      "INSERT INTO exercises (id, name, category) VALUES (2, 'Agachamento Custom', 'Pernas');"
    );
    db.runSync(
      "INSERT INTO workout_routines (id, name, description) VALUES (10, 'Treino A', 'Peito e Pernas');"
    );
    db.runSync(
      "INSERT INTO routine_exercises (id, routine_id, exercise_id, target_sets, target_reps, rest_time_seconds, order_index) VALUES (100, 10, 1, 4, '8', 90, 1);"
    );
    db.runSync(
      "INSERT INTO workout_sessions (id, routine_id, routine_name, start_time, end_time) VALUES (50, 10, 'Treino A', '2026-10-01T10:00:00.000Z', '2026-10-01T10:50:00.000Z');"
    );
    db.runSync(
      "INSERT INTO exercise_logs (id, session_id, exercise_id, exercise_name, set_number, reps_completed, weight_kg) VALUES (500, 50, 1, 'Supino Reto', 1, 10, 80);"
    );

    initDatabase();

    const versionRow = db.getFirstSync<{ user_version: number }>('PRAGMA user_version;');
    expect(versionRow?.user_version).toBe(CURRENT_DB_VERSION);

    const sessions = localDbService.getWorkoutSessions();
    expect(sessions).toHaveLength(1);
    expect(sessions[0].logs[0].weight_kg).toBe(80);
    expect(sessions[0].logs[0].set_type).toBe('normal');

    const routines = localDbService.getRoutines();
    expect(routines).toHaveLength(1);
    expect(routines[0].exercises).toHaveLength(1);

    // Garante que tabelas novas foram criadas
    localDbService.addBodyWeightLog(79.4, '2026-12-01T08:00:00.000Z', 'Em jejum');
    expect(localDbService.getBodyWeightLogs()).toHaveLength(1);
  });

  it('migra de um banco v3 para v4 preenchendo catalog_key dos exercícios padrão existentes', () => {
    db.execSync(`
      CREATE TABLE exercises (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        equipment TEXT DEFAULT 'Livre',
        target_muscle TEXT DEFAULT '',
        instructions TEXT DEFAULT '',
        gif_url TEXT DEFAULT NULL,
        is_custom INTEGER DEFAULT 0
      );
      CREATE TABLE workout_routines (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, description TEXT);
      CREATE TABLE routine_exercises (id INTEGER PRIMARY KEY AUTOINCREMENT, routine_id INTEGER NOT NULL, exercise_id INTEGER NOT NULL, target_sets INTEGER DEFAULT 3, target_reps TEXT DEFAULT '10', rest_time_seconds INTEGER DEFAULT 60, order_index INTEGER DEFAULT 1);
      CREATE TABLE workout_sessions (id INTEGER PRIMARY KEY AUTOINCREMENT, routine_id INTEGER, routine_name TEXT, start_time TEXT NOT NULL, end_time TEXT NOT NULL);
      CREATE TABLE exercise_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, session_id INTEGER NOT NULL, exercise_id INTEGER NOT NULL, exercise_name TEXT NOT NULL, set_number INTEGER NOT NULL, reps_completed INTEGER NOT NULL, weight_kg REAL DEFAULT 0.0, set_type TEXT DEFAULT 'normal');
      CREATE TABLE body_weight_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, weight_kg REAL NOT NULL, notes TEXT DEFAULT '');
      CREATE TABLE user_settings (id INTEGER PRIMARY KEY CHECK (id = 1), athlete_name TEXT NOT NULL DEFAULT 'Atleta', weekly_goal INTEGER NOT NULL DEFAULT 4, default_rest_seconds INTEGER NOT NULL DEFAULT 60, auto_start_rest_timer INTEGER NOT NULL DEFAULT 1, sound_alert_enabled INTEGER NOT NULL DEFAULT 1, vibration_alert_enabled INTEGER NOT NULL DEFAULT 1, weight_unit TEXT NOT NULL DEFAULT 'kg', one_rm_formula TEXT NOT NULL DEFAULT 'epley', language TEXT NOT NULL DEFAULT 'pt-BR');
      CREATE TABLE active_workout_draft (id INTEGER PRIMARY KEY CHECK (id = 1), routine_id INTEGER, routine_name TEXT NOT NULL, started_at_ms INTEGER NOT NULL, draft_json TEXT NOT NULL, updated_at TEXT NOT NULL);
      PRAGMA user_version = 3;
    `);

    const firstDefault = DEFAULT_EXERCISES[0];
    db.runSync(
      'INSERT INTO exercises (id, name, category, equipment, target_muscle, instructions, is_custom) VALUES (1, ?, ?, ?, ?, ?, 0);',
      [
        firstDefault.name,
        firstDefault.category,
        firstDefault.equipment,
        firstDefault.target_muscle,
        firstDefault.instructions,
      ]
    );
    db.runSync(
      "INSERT INTO exercises (id, name, category, is_custom) VALUES (2, 'Exercício Exclusivo', 'Peito', 1);"
    );

    initDatabase();

    const defaultRow = localDbService.getExerciseById(1);
    const customRow = localDbService.getExerciseById(2);

    expect(defaultRow?.catalog_key).toBeTruthy();
    expect(customRow?.catalog_key).toBeNull();
  });

  it('migra preferências do banco legado gymtracker.db durante o boot inicial', () => {
    const legacyDb = openMemoryDatabaseSync('gymtracker.db');
    legacyDb.execSync(`
      CREATE TABLE user_settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        athlete_name TEXT,
        weekly_goal INTEGER,
        default_rest_seconds INTEGER,
        auto_start_rest_timer INTEGER,
        sound_alert_enabled INTEGER,
        vibration_alert_enabled INTEGER,
        weight_unit TEXT,
        one_rm_formula TEXT,
        language TEXT
      );
      INSERT INTO user_settings VALUES (1, 'Lucas Moura', 5, 90, 0, 1, 0, 'lb', 'brzycki', 'pt-BR');
    `);

    initDatabase();

    const settings = settingsService.getSettings();
    expect(settings.athleteName).toBe('Lucas Moura');
    expect(settings.weeklyGoal).toBe(5);
    expect(settings.defaultRestSeconds).toBe(90);
    expect(settings.autoStartRestTimer).toBe(false);
    expect(settings.weightUnit).toBe('lb');
    expect(settings.oneRmFormula).toBe('brzycki');
  });
});
