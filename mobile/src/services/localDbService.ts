import { db } from '../database/db';
import { DEFAULT_EXERCISES } from '../data/defaultExercises';

export type SetType = 'normal' | 'warmup' | 'dropset' | 'failure';

export interface Exercise {
  id: number;
  name: string;
  category: string;
  equipment?: string;
  target_muscle?: string;
  instructions?: string;
  gif_url?: string | null;
  is_custom?: number;
}

export interface RoutineExercise {
  id: number;
  routine_id: number;
  exercise_id: number;
  target_sets: number;
  target_reps: string;
  rest_time_seconds: number;
  exercise_details: {
    name: string;
    category: string;
  };
}

export interface Routine {
  id: number;
  name: string;
  description: string;
  exercises: RoutineExercise[];
}

export interface ExerciseLog {
  id?: number;
  exercise_id: number;
  exercise_name: string;
  set_number: number;
  reps_completed: number;
  weight_kg: number;
  set_type?: SetType;
}

export interface WorkoutSession {
  id: number;
  routine_id: number | null;
  routine_name: string;
  start_time: string;
  end_time: string;
  logs: ExerciseLog[];
}

export interface ProgressionLog {
  id: number;
  exercise_id: number;
  exercise_name: string;
  set_number: number;
  reps_completed: number;
  weight_kg: number;
  set_type?: SetType;
  start_time: string;
  routine_name: string;
}

export interface BodyWeightLog {
  id: number;
  date: string;
  weight_kg: number;
  notes?: string;
}

interface WorkoutRoutineRow {
  id: number;
  name: string;
  description: string;
}

export interface WeeklyStats {
  completedThisWeek: number;
  targetWeekly: number;
  activeDays: boolean[]; // [Seg, Ter, Qua, Qui, Sex, Sáb, Dom]
}

interface RoutineExerciseRow {
  id: number;
  routine_id: number;
  exercise_id: number;
  target_sets: number;
  target_reps: string;
  rest_time_seconds: number;
  exercise_name: string;
  exercise_category: string;
}

interface WorkoutSessionRow {
  id: number;
  routine_id: number | null;
  routine_name: string;
  start_time: string;
  end_time: string;
}

interface ExerciseLogRow {
  id: number;
  session_id: number;
  exercise_id: number;
  exercise_name: string;
  set_number: number;
  reps_completed: number;
  weight_kg: number;
  set_type?: string | null;
}

export interface BackupData {
  version: number;
  exportedAt: string;
  exercises: Exercise[];
  routines: any[];
  routine_exercises: any[];
  workout_sessions: any[];
  exercise_logs: any[];
  body_weight_logs?: BodyWeightLog[];
}

export interface ExerciseProgressPoint {
  session_id: number;
  date: string;
  max_weight: number;
  best_reps: number;
  estimated_1rm: number;
  total_volume: number;
}

let hasSeededCatalogInSession = false;

const normalizeSetType = (raw?: string | null): SetType => {
  if (raw === 'warmup' || raw === 'dropset' || raw === 'failure') {
    return raw;
  }
  return 'normal';
};

const ensureExercisesSchema = () => {
  try {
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
    `);

    const columns = db.getAllSync<{ name: string }>('PRAGMA table_info(exercises);');
    const columnNames = new Set(columns.map((c) => c.name));

    if (!columnNames.has('equipment')) {
      db.execSync(`ALTER TABLE exercises ADD COLUMN equipment TEXT DEFAULT 'Livre';`);
    }
    if (!columnNames.has('target_muscle')) {
      db.execSync(`ALTER TABLE exercises ADD COLUMN target_muscle TEXT DEFAULT '';`);
    }
    if (!columnNames.has('instructions')) {
      db.execSync(`ALTER TABLE exercises ADD COLUMN instructions TEXT DEFAULT '';`);
    }
    if (!columnNames.has('gif_url')) {
      db.execSync(`ALTER TABLE exercises ADD COLUMN gif_url TEXT DEFAULT NULL;`);
    }
    if (!columnNames.has('is_custom')) {
      db.execSync(`ALTER TABLE exercises ADD COLUMN is_custom INTEGER DEFAULT 0;`);
    }
  } catch (err) {
    console.error('Erro ao migrar schema de exercises:', err);
  }
};

const ensureLogsAndBodyWeightSchema = () => {
  try {
    db.execSync(`
      CREATE TABLE IF NOT EXISTS workout_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        routine_id INTEGER,
        routine_name TEXT,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS exercise_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id INTEGER NOT NULL,
        exercise_id INTEGER NOT NULL,
        exercise_name TEXT NOT NULL,
        set_number INTEGER NOT NULL,
        reps_completed INTEGER NOT NULL,
        weight_kg REAL NOT NULL,
        set_type TEXT DEFAULT 'normal'
      );
      CREATE TABLE IF NOT EXISTS body_weight_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        weight_kg REAL NOT NULL,
        notes TEXT DEFAULT ''
      );
    `);

    const logColumns = db.getAllSync<{ name: string }>('PRAGMA table_info(exercise_logs);');
    const logColumnNames = new Set(logColumns.map((c) => c.name));

    if (!logColumnNames.has('set_type')) {
      db.execSync(`ALTER TABLE exercise_logs ADD COLUMN set_type TEXT DEFAULT 'normal';`);
    }
  } catch (err) {
    console.error('Erro ao migrar schema de logs/peso corporal:', err);
  }
};

export const localDbService = {
  // --- SINCRONIZAÇÃO IDEMPOTENTE DO CATÁLOGO PADRÃO ---
  syncDefaultExercises: (force: boolean = false): number => {
    try {
      ensureExercisesSchema();
      if (hasSeededCatalogInSession && !force) return 0;

      const existingRows = db.getAllSync<Exercise>('SELECT * FROM exercises;');
      const existingByName = new Map<string, Exercise>();

      existingRows.forEach((row) => {
        existingByName.set(row.name.trim().toLowerCase(), row);
      });

      let insertedCount = 0;

      db.withTransactionSync(() => {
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
      });

      hasSeededCatalogInSession = true;
      return insertedCount;
    } catch (err) {
      console.error('Erro ao sincronizar catálogo de exercícios:', err);
      return 0;
    }
  },

  // --- EXERCÍCIOS ---
  getExercises: (): Exercise[] => {
    try {
      localDbService.syncDefaultExercises(false);
      return db.getAllSync<Exercise>('SELECT * FROM exercises ORDER BY name ASC;');
    } catch (err) {
      console.error('Erro em getExercises:', err);
      return [];
    }
  },

  getExerciseById: (id: number): Exercise | null => {
    try {
      ensureExercisesSchema();
      const row = db.getFirstSync<Exercise>('SELECT * FROM exercises WHERE id = ?;', [id]);
      return row ?? null;
    } catch (err) {
      console.error('Erro em getExerciseById:', err);
      return null;
    }
  },

  updateExerciseGif: (id: number, gifUrl: string | null): boolean => {
    try {
      ensureExercisesSchema();
      const cleanUrl = gifUrl && gifUrl.trim().length > 0 ? gifUrl.trim() : null;
      db.runSync('UPDATE exercises SET gif_url = ? WHERE id = ?;', [cleanUrl, id]);
      return true;
    } catch (err) {
      console.error('Erro ao atualizar GIF do exercício:', err);
      return false;
    }
  },

  createExercise: (
    name: string,
    category: string,
    equipment: string = 'Livre',
    targetMuscle: string = '',
    instructions: string = ''
  ): number => {
    try {
      ensureExercisesSchema();
      const res = db.runSync(
        `INSERT INTO exercises (name, category, equipment, target_muscle, instructions, is_custom)
         VALUES (?, ?, ?, ?, ?, 1);`,
        [
          name.trim(),
          category.trim(),
          equipment.trim() || 'Livre',
          targetMuscle.trim(),
          instructions.trim(),
        ]
      );
      return res.lastInsertRowId;
    } catch (err) {
      console.error('Erro em createExercise:', err);
      throw err;
    }
  },

  // --- ROTINAS ---
  getRoutines: (): Routine[] => {
    try {
      const routines = db.getAllSync<WorkoutRoutineRow>(
        'SELECT * FROM workout_routines ORDER BY id DESC;'
      );

      return routines.map((r: WorkoutRoutineRow): Routine => {
        const exercises = db.getAllSync<RoutineExerciseRow>(
          `
          SELECT re.id, re.routine_id, re.exercise_id, re.target_sets, re.target_reps, re.rest_time_seconds,
                 e.name as exercise_name, e.category as exercise_category
          FROM routine_exercises re
          JOIN exercises e ON re.exercise_id = e.id
          WHERE re.routine_id = ?
          ORDER BY re.order_index ASC;
        `,
          [r.id]
        );

        return {
          id: r.id,
          name: r.name,
          description: r.description,
          exercises: exercises.map((ex: RoutineExerciseRow): RoutineExercise => ({
            id: ex.id,
            routine_id: ex.routine_id,
            exercise_id: ex.exercise_id,
            target_sets: ex.target_sets,
            target_reps: ex.target_reps,
            rest_time_seconds: ex.rest_time_seconds,
            exercise_details: {
              name: ex.exercise_name,
              category: ex.exercise_category,
            },
          })),
        };
      });
    } catch (err) {
      console.error('Erro em getRoutines:', err);
      return [];
    }
  },

  getRoutineById: (id: number): Routine | null => {
    try {
      const routine = db.getFirstSync<WorkoutRoutineRow>(
        'SELECT * FROM workout_routines WHERE id = ?;',
        [id]
      );
      if (!routine) return null;

      const exercises = db.getAllSync<RoutineExerciseRow>(
        `
        SELECT re.id, re.routine_id, re.exercise_id, re.target_sets, re.target_reps, re.rest_time_seconds,
               e.name as exercise_name, e.category as exercise_category
        FROM routine_exercises re
        JOIN exercises e ON re.exercise_id = e.id
        WHERE re.routine_id = ?
        ORDER BY re.order_index ASC;
      `,
        [id]
      );

      return {
        id: routine.id,
        name: routine.name,
        description: routine.description,
        exercises: exercises.map((ex: RoutineExerciseRow): RoutineExercise => ({
          id: ex.id,
          routine_id: ex.routine_id,
          exercise_id: ex.exercise_id,
          target_sets: ex.target_sets,
          target_reps: ex.target_reps,
          rest_time_seconds: ex.rest_time_seconds,
          exercise_details: {
            name: ex.exercise_name,
            category: ex.exercise_category,
          },
        })),
      };
    } catch (err) {
      console.error('Erro em getRoutineById:', err);
      return null;
    }
  },

  createRoutine: (name: string, description: string): number => {
    try {
      const res = db.runSync(
        'INSERT INTO workout_routines (name, description) VALUES (?, ?);',
        [name, description]
      );
      return res.lastInsertRowId;
    } catch (err) {
      console.error('Erro em createRoutine:', err);
      throw err;
    }
  },

  deleteRoutine: (id: number) => {
    try {
      db.runSync('DELETE FROM routine_exercises WHERE routine_id = ?;', [id]);
      db.runSync('DELETE FROM workout_routines WHERE id = ?;', [id]);
    } catch (err) {
      console.error('Erro em deleteRoutine:', err);
    }
  },

  addExerciseToRoutine: (
    routineId: number,
    exerciseId: number,
    targetSets: number,
    targetReps: string,
    restTimeSeconds: number
  ) => {
    try {
      const countRes = db.getFirstSync<{ total: number }>(
        'SELECT COUNT(*) as total FROM routine_exercises WHERE routine_id = ?;',
        [routineId]
      );
      const orderIndex = (countRes?.total || 0) + 1;

      db.runSync(
        `
        INSERT INTO routine_exercises (routine_id, exercise_id, target_sets, target_reps, rest_time_seconds, order_index)
        VALUES (?, ?, ?, ?, ?, ?);
      `,
        [routineId, exerciseId, targetSets, targetReps, restTimeSeconds, orderIndex]
      );
    } catch (err) {
      console.error('Erro em addExerciseToRoutine:', err);
      throw err;
    }
  },

  deleteRoutineExercise: (routineExerciseId: number) => {
    try {
      db.runSync('DELETE FROM routine_exercises WHERE id = ?;', [routineExerciseId]);
    } catch (err) {
      console.error('Erro em deleteRoutineExercise:', err);
    }
  },

  updateRoutineExerciseTarget: (
    id: number,
    targetSets: number,
    targetReps: string,
    restTimeSeconds: number
  ) => {
    try {
      db.runSync(
        `
        UPDATE routine_exercises 
        SET target_sets = ?, target_reps = ?, rest_time_seconds = ?
        WHERE id = ?;
      `,
        [targetSets, targetReps, restTimeSeconds, id]
      );
    } catch (err) {
      console.error('Erro em updateRoutineExerciseTarget:', err);
      throw err;
    }
  },

  // --- SESSÕES E HISTÓRICO ---
  saveWorkoutSession: (
    routineId: number,
    routineName: string,
    startTime: string,
    endTime: string,
    logs: ExerciseLog[]
  ) => {
    try {
      ensureLogsAndBodyWeightSchema();
      const result = db.runSync(
        `
        INSERT INTO workout_sessions (routine_id, routine_name, start_time, end_time)
        VALUES (?, ?, ?, ?);
      `,
        [routineId, routineName, startTime, endTime]
      );

      const sessionId = result.lastInsertRowId;

      for (const log of logs) {
        db.runSync(
          `
          INSERT INTO exercise_logs (session_id, exercise_id, exercise_name, set_number, reps_completed, weight_kg, set_type)
          VALUES (?, ?, ?, ?, ?, ?, ?);
        `,
          [
            sessionId,
            log.exercise_id,
            log.exercise_name,
            log.set_number,
            log.reps_completed,
            log.weight_kg,
            normalizeSetType(log.set_type),
          ]
        );
      }
    } catch (err) {
      console.error('Erro em saveWorkoutSession:', err);
      throw err;
    }
  },

  getWorkoutSessions: (): WorkoutSession[] => {
    try {
      ensureLogsAndBodyWeightSchema();
      const sessions = db.getAllSync<WorkoutSessionRow>(
        'SELECT * FROM workout_sessions ORDER BY id DESC;'
      );

      return sessions.map((s: WorkoutSessionRow): WorkoutSession => {
        const logs = db.getAllSync<ExerciseLogRow>(
          'SELECT * FROM exercise_logs WHERE session_id = ? ORDER BY id ASC;',
          [s.id]
        );

        return {
          id: s.id,
          routine_id: s.routine_id,
          routine_name: s.routine_name,
          start_time: s.start_time,
          end_time: s.end_time,
          logs: logs.map((l: ExerciseLogRow): ExerciseLog => ({
            id: l.id,
            exercise_id: l.exercise_id,
            exercise_name: l.exercise_name,
            set_number: l.set_number,
            reps_completed: l.reps_completed,
            weight_kg: l.weight_kg,
            set_type: normalizeSetType(l.set_type),
          })),
        };
      });
    } catch (err) {
      console.error('Erro em getWorkoutSessions:', err);
      return [];
    }
  },

  getWorkoutSessionById: (sessionId: number): WorkoutSession | null => {
    try {
      ensureLogsAndBodyWeightSchema();
      const session = db.getFirstSync<WorkoutSessionRow>(
        'SELECT * FROM workout_sessions WHERE id = ?;',
        [sessionId]
      );
      if (!session) return null;

      const logs = db.getAllSync<ExerciseLogRow>(
        'SELECT * FROM exercise_logs WHERE session_id = ? ORDER BY id ASC;',
        [session.id]
      );

      return {
        id: session.id,
        routine_id: session.routine_id,
        routine_name: session.routine_name,
        start_time: session.start_time,
        end_time: session.end_time,
        logs: logs.map((l: ExerciseLogRow): ExerciseLog => ({
          id: l.id,
          exercise_id: l.exercise_id,
          exercise_name: l.exercise_name,
          set_number: l.set_number,
          reps_completed: l.reps_completed,
          weight_kg: l.weight_kg,
          set_type: normalizeSetType(l.set_type),
        })),
      };
    } catch (err) {
      console.error('Erro em getWorkoutSessionById:', err);
      return null;
    }
  },

  updateWorkoutSessionLogs: (sessionId: number, logs: ExerciseLog[]): boolean => {
    try {
      ensureLogsAndBodyWeightSchema();
      db.withTransactionSync(() => {
        db.runSync('DELETE FROM exercise_logs WHERE session_id = ?;', [sessionId]);

        for (const log of logs) {
          db.runSync(
            `
            INSERT INTO exercise_logs (session_id, exercise_id, exercise_name, set_number, reps_completed, weight_kg, set_type)
            VALUES (?, ?, ?, ?, ?, ?, ?);
          `,
            [
              sessionId,
              log.exercise_id,
              log.exercise_name,
              log.set_number,
              log.reps_completed,
              log.weight_kg,
              normalizeSetType(log.set_type),
            ]
          );
        }
      });
      return true;
    } catch (err) {
      console.error('Erro ao atualizar logs da sessão:', err);
      return false;
    }
  },

  deleteWorkoutSession: (sessionId: number): boolean => {
    try {
      ensureLogsAndBodyWeightSchema();
      db.withTransactionSync(() => {
        db.runSync('DELETE FROM exercise_logs WHERE session_id = ?;', [sessionId]);
        db.runSync('DELETE FROM workout_sessions WHERE id = ?;', [sessionId]);
      });
      return true;
    } catch (err) {
      console.error('Erro ao excluir sessão de treino:', err);
      return false;
    }
  },

  // --- PROGRESSÃO ---
  getExerciseProgression: (exerciseId?: number | null): ProgressionLog[] => {
    try {
      ensureLogsAndBodyWeightSchema();
      if (exerciseId && exerciseId > 0) {
        return db
          .getAllSync<ProgressionLog>(
            `
          SELECT 
            el.id,
            el.exercise_id,
            el.exercise_name,
            el.set_number,
            el.reps_completed,
            el.weight_kg,
            el.set_type,
            ws.start_time,
            ws.routine_name
          FROM exercise_logs el
          JOIN workout_sessions ws ON el.session_id = ws.id
          WHERE el.exercise_id = ?
          ORDER BY ws.start_time DESC, el.set_number ASC;
        `,
            [exerciseId]
          )
          .map((row) => ({ ...row, set_type: normalizeSetType(row.set_type) }));
      } else {
        return db
          .getAllSync<ProgressionLog>(
            `
          SELECT 
            el.id,
            el.exercise_id,
            el.exercise_name,
            el.set_number,
            el.reps_completed,
            el.weight_kg,
            el.set_type,
            ws.start_time,
            ws.routine_name
          FROM exercise_logs el
          JOIN workout_sessions ws ON el.session_id = ws.id
          ORDER BY ws.start_time DESC, el.set_number ASC;
        `
          )
          .map((row) => ({ ...row, set_type: normalizeSetType(row.set_type) }));
      }
    } catch (err) {
      console.error('Erro em getExerciseProgression:', err);
      return [];
    }
  },

  // --- BUSCA HISTÓRICO DA ÚLTIMA SESSÃO DE UM EXERCÍCIO ---
  getLastPerformanceForExercise: (exerciseId: number): ExerciseLog[] => {
    try {
      ensureLogsAndBodyWeightSchema();
      const lastSession = db.getFirstSync<{ session_id: number }>(
        `
        SELECT session_id 
        FROM exercise_logs 
        WHERE exercise_id = ? 
        ORDER BY id DESC LIMIT 1;
      `,
        [exerciseId]
      );

      if (!lastSession) return [];

      return db
        .getAllSync<ExerciseLogRow>(
          `
        SELECT set_number, reps_completed, weight_kg, exercise_id, exercise_name, set_type
        FROM exercise_logs
        WHERE session_id = ? AND exercise_id = ?
        ORDER BY set_number ASC;
      `,
          [lastSession.session_id, exerciseId]
        )
        .map((row) => ({
          set_number: row.set_number,
          reps_completed: row.reps_completed,
          weight_kg: row.weight_kg,
          exercise_id: row.exercise_id,
          exercise_name: row.exercise_name,
          set_type: normalizeSetType(row.set_type),
        }));
    } catch (err) {
      console.error('Erro em getLastPerformanceForExercise:', err);
      return [];
    }
  },

  getWeeklyStats: (targetWeekly: number = 4): WeeklyStats => {
    try {
      ensureLogsAndBodyWeightSchema();
      const now = new Date();
      const dayOfWeek = now.getDay();
      const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

      const monday = new Date(now);
      monday.setDate(now.getDate() + diffToMonday);
      monday.setHours(0, 0, 0, 0);

      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      sunday.setHours(23, 59, 59, 999);

      const sessions = db.getAllSync<WorkoutSessionRow>(
        `
        SELECT * FROM workout_sessions 
        WHERE start_time >= ? AND start_time <= ?;
      `,
        [monday.toISOString(), sunday.toISOString()]
      );

      const activeDays = [false, false, false, false, false, false, false];

      sessions.forEach((s) => {
        const date = new Date(s.start_time);
        const d = date.getDay();
        const idx = d === 0 ? 6 : d - 1;
        activeDays[idx] = true;
      });

      return {
        completedThisWeek: sessions.length,
        targetWeekly,
        activeDays,
      };
    } catch (err) {
      console.error('Erro em getWeeklyStats:', err);
      return {
        completedThisWeek: 0,
        targetWeekly,
        activeDays: [false, false, false, false, false, false, false],
      };
    }
  },

  getLatestWorkoutSession: (): WorkoutSession | null => {
    try {
      ensureLogsAndBodyWeightSchema();
      const session = db.getFirstSync<WorkoutSessionRow>(
        'SELECT * FROM workout_sessions ORDER BY id DESC LIMIT 1;'
      );
      if (!session) return null;

      const logs = db.getAllSync<ExerciseLogRow>(
        'SELECT * FROM exercise_logs WHERE session_id = ? ORDER BY id ASC;',
        [session.id]
      );

      return {
        id: session.id,
        routine_id: session.routine_id,
        routine_name: session.routine_name,
        start_time: session.start_time,
        end_time: session.end_time,
        logs: logs.map((l: ExerciseLogRow): ExerciseLog => ({
          id: l.id,
          exercise_id: l.exercise_id,
          exercise_name: l.exercise_name,
          set_number: l.set_number,
          reps_completed: l.reps_completed,
          weight_kg: l.weight_kg,
          set_type: normalizeSetType(l.set_type),
        })),
      };
    } catch (err) {
      console.error('Erro em getLatestWorkoutSession:', err);
      return null;
    }
  },

  // --- MÉTRICAS CORPORAIS (PESO CORPORAL) ---
  getBodyWeightLogs: (): BodyWeightLog[] => {
    try {
      ensureLogsAndBodyWeightSchema();
      return db.getAllSync<BodyWeightLog>(
        'SELECT * FROM body_weight_logs ORDER BY date DESC, id DESC;'
      );
    } catch (err) {
      console.error('Erro ao buscar registros de peso corporal:', err);
      return [];
    }
  },

  getLatestBodyWeight: (): {
    current: BodyWeightLog | null;
    previous: BodyWeightLog | null;
  } => {
    try {
      ensureLogsAndBodyWeightSchema();
      const rows = db.getAllSync<BodyWeightLog>(
        'SELECT * FROM body_weight_logs ORDER BY date DESC, id DESC LIMIT 2;'
      );
      return {
        current: rows[0] ?? null,
        previous: rows[1] ?? null,
      };
    } catch (err) {
      console.error('Erro ao buscar último peso corporal:', err);
      return { current: null, previous: null };
    }
  },

  addBodyWeightLog: (
    weightKg: number,
    dateIso?: string,
    notes: string = ''
  ): number => {
    try {
      ensureLogsAndBodyWeightSchema();
      const entryDate = dateIso || new Date().toISOString();
      const res = db.runSync(
        'INSERT INTO body_weight_logs (date, weight_kg, notes) VALUES (?, ?, ?);',
        [entryDate, weightKg, notes.trim()]
      );
      return res.lastInsertRowId;
    } catch (err) {
      console.error('Erro ao salvar peso corporal:', err);
      throw err;
    }
  },

  deleteBodyWeightLog: (id: number): boolean => {
    try {
      ensureLogsAndBodyWeightSchema();
      db.runSync('DELETE FROM body_weight_logs WHERE id = ?;', [id]);
      return true;
    } catch (err) {
      console.error('Erro ao remover registro de peso corporal:', err);
      return false;
    }
  },

  // --- ATUALIZAR EXERCÍCIO ---
  updateExercise: (
    id: number,
    name: string,
    category: string,
    equipment?: string
  ): boolean => {
    try {
      ensureExercisesSchema();
      if (equipment !== undefined) {
        db.runSync(
          'UPDATE exercises SET name = ?, category = ?, equipment = ? WHERE id = ?;',
          [name.trim(), category.trim(), equipment.trim(), id]
        );
      } else {
        db.runSync('UPDATE exercises SET name = ?, category = ? WHERE id = ?;', [
          name.trim(),
          category.trim(),
          id,
        ]);
      }
      return true;
    } catch (err) {
      console.error('Erro ao atualizar exercício:', err);
      return false;
    }
  },

  // --- EXCLUIR EXERCÍCIO COM VALIDAÇÃO ---
  deleteExercise: (id: number): { success: boolean; message?: string } => {
    try {
      const inRoutine = db.getFirstSync<{ count: number }>(
        'SELECT COUNT(*) as count FROM routine_exercises WHERE exercise_id = ?;',
        [id]
      );

      if (inRoutine && inRoutine.count > 0) {
        return {
          success: false,
          message:
            'Este exercício está vinculado a uma rotina de treino ativa. Remova-o da rotina antes de excluir.',
        };
      }

      db.runSync('DELETE FROM exercises WHERE id = ?;', [id]);
      return { success: true };
    } catch (err) {
      console.error('Erro ao deletar exercício:', err);
      return { success: false, message: 'Erro de banco de dados ao excluir exercício.' };
    }
  },

  // --- BACKUP & RESTAURAÇÃO DE DADOS ---
  exportDatabaseJSON: (): BackupData => {
    try {
      ensureExercisesSchema();
      ensureLogsAndBodyWeightSchema();
      db.execSync(`
        CREATE TABLE IF NOT EXISTS workout_routines (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          description TEXT
        );
        CREATE TABLE IF NOT EXISTS routine_exercises (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          routine_id INTEGER NOT NULL,
          exercise_id INTEGER NOT NULL,
          target_sets INTEGER,
          target_reps TEXT,
          rest_time_seconds INTEGER,
          order_index INTEGER
        );
      `);

      const safeQuery = <T>(query: string): T[] => {
        try {
          return db.getAllSync<T>(query) || [];
        } catch (e) {
          console.warn(`Aviso ao ler tabela (${query}):`, e);
          return [];
        }
      };

      const exercises = safeQuery<Exercise>('SELECT * FROM exercises;');
      const routines = safeQuery<any>('SELECT * FROM workout_routines;');
      const routine_exercises = safeQuery<any>('SELECT * FROM routine_exercises;');
      const workout_sessions = safeQuery<any>('SELECT * FROM workout_sessions;');
      const exercise_logs = safeQuery<any>('SELECT * FROM exercise_logs;');
      const body_weight_logs = safeQuery<BodyWeightLog>('SELECT * FROM body_weight_logs;');

      return {
        version: 3,
        exportedAt: new Date().toISOString(),
        exercises,
        routines,
        routine_exercises,
        workout_sessions,
        exercise_logs,
        body_weight_logs,
      };
    } catch (err) {
      console.error('Erro ao exportar banco:', err);
      throw err;
    }
  },

  importDatabaseJSON: (backup: BackupData): boolean => {
    try {
      if (!backup || !Array.isArray(backup.exercises)) {
        throw new Error('Formato de backup inválido.');
      }

      ensureExercisesSchema();
      ensureLogsAndBodyWeightSchema();
      db.execSync(`
        CREATE TABLE IF NOT EXISTS workout_routines (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, description TEXT);
        CREATE TABLE IF NOT EXISTS routine_exercises (id INTEGER PRIMARY KEY AUTOINCREMENT, routine_id INTEGER NOT NULL, exercise_id INTEGER NOT NULL, target_sets INTEGER, target_reps TEXT, rest_time_seconds INTEGER, order_index INTEGER);
      `);

      db.execSync(`
        DELETE FROM body_weight_logs;
        DELETE FROM exercise_logs;
        DELETE FROM workout_sessions;
        DELETE FROM routine_exercises;
        DELETE FROM workout_routines;
        DELETE FROM exercises;
      `);

      backup.exercises.forEach((ex) => {
        db.runSync(
          `INSERT INTO exercises (id, name, category, equipment, target_muscle, instructions, gif_url, is_custom)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
          [
            ex.id,
            ex.name,
            ex.category,
            ex.equipment || 'Livre',
            ex.target_muscle || '',
            ex.instructions || '',
            ex.gif_url ?? null,
            ex.is_custom ?? 0,
          ]
        );
      });

      if (Array.isArray(backup.routines)) {
        backup.routines.forEach((r) => {
          db.runSync(
            'INSERT INTO workout_routines (id, name, description) VALUES (?, ?, ?);',
            [r.id, r.name, r.description || '']
          );
        });
      }

      if (Array.isArray(backup.routine_exercises)) {
        backup.routine_exercises.forEach((re) => {
          db.runSync(
            'INSERT INTO routine_exercises (id, routine_id, exercise_id, target_sets, target_reps, rest_time_seconds, order_index) VALUES (?, ?, ?, ?, ?, ?, ?);',
            [
              re.id,
              re.routine_id,
              re.exercise_id,
              re.target_sets,
              re.target_reps,
              re.rest_time_seconds,
              re.order_index || 1,
            ]
          );
        });
      }

      if (Array.isArray(backup.workout_sessions)) {
        backup.workout_sessions.forEach((ws) => {
          db.runSync(
            'INSERT INTO workout_sessions (id, routine_id, routine_name, start_time, end_time) VALUES (?, ?, ?, ?, ?);',
            [ws.id, ws.routine_id, ws.routine_name, ws.start_time, ws.end_time]
          );
        });
      }

      if (Array.isArray(backup.exercise_logs)) {
        backup.exercise_logs.forEach((el) => {
          db.runSync(
            'INSERT INTO exercise_logs (id, session_id, exercise_id, exercise_name, set_number, reps_completed, weight_kg, set_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?);',
            [
              el.id,
              el.session_id,
              el.exercise_id,
              el.exercise_name,
              el.set_number,
              el.reps_completed,
              el.weight_kg,
              normalizeSetType(el.set_type),
            ]
          );
        });
      }

      if (Array.isArray(backup.body_weight_logs)) {
        backup.body_weight_logs.forEach((bw) => {
          db.runSync(
            'INSERT INTO body_weight_logs (id, date, weight_kg, notes) VALUES (?, ?, ?, ?);',
            [bw.id, bw.date, bw.weight_kg, bw.notes || '']
          );
        });
      }

      hasSeededCatalogInSession = false;
      localDbService.syncDefaultExercises(true);

      return true;
    } catch (err) {
      console.error('Erro ao importar banco:', err);
      return false;
    }
  },

  resetDatabaseData: (): boolean => {
    try {
      ensureLogsAndBodyWeightSchema();
      db.execSync(`
        DELETE FROM body_weight_logs;
        DELETE FROM exercise_logs;
        DELETE FROM workout_sessions;
        DELETE FROM routine_exercises;
        DELETE FROM workout_routines;
        DELETE FROM exercises;
      `);
      hasSeededCatalogInSession = false;
      return true;
    } catch (err) {
      console.error('Erro ao resetar banco:', err);
      return false;
    }
  },

  // --- REORDENAR EXERCÍCIOS DA ROTINA ---
  moveRoutineExercise: (
    routineId: number,
    routineExerciseId: number,
    direction: 'up' | 'down'
  ): boolean => {
    try {
      const exercises = db.getAllSync<{ id: number; order_index: number }>(
        `
        SELECT id, order_index FROM routine_exercises 
        WHERE routine_id = ? 
        ORDER BY order_index ASC, id ASC;
      `,
        [routineId]
      );

      const currentIndex = exercises.findIndex((e) => e.id === routineExerciseId);
      if (currentIndex === -1) return false;

      const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;

      if (targetIndex < 0 || targetIndex >= exercises.length) return false;

      const currentItem = exercises[currentIndex];
      const targetItem = exercises[targetIndex];

      const currentOrder = currentItem.order_index ?? currentIndex + 1;
      const targetOrder = targetItem.order_index ?? targetIndex + 1;

      if (currentOrder === targetOrder) {
        db.runSync('UPDATE routine_exercises SET order_index = ? WHERE id = ?;', [
          targetIndex + 1,
          currentItem.id,
        ]);
        db.runSync('UPDATE routine_exercises SET order_index = ? WHERE id = ?;', [
          currentIndex + 1,
          targetItem.id,
        ]);
      } else {
        db.runSync('UPDATE routine_exercises SET order_index = ? WHERE id = ?;', [
          targetOrder,
          currentItem.id,
        ]);
        db.runSync('UPDATE routine_exercises SET order_index = ? WHERE id = ?;', [
          currentOrder,
          targetItem.id,
        ]);
      }

      return true;
    } catch (err) {
      console.error('Erro ao reordenar exercício:', err);
      return false;
    }
  },

  // --- OBTER RECORDE PESSOAL (PR - DESCONSIDERA AQUECIMENTO) ---
  getExercisePR: (exerciseId: number): number => {
    try {
      ensureLogsAndBodyWeightSchema();
      const result = db.getFirstSync<{ max_weight: number }>(
        `
        SELECT MAX(weight_kg) as max_weight 
        FROM exercise_logs 
        WHERE exercise_id = ? 
          AND weight_kg > 0
          AND COALESCE(set_type, 'normal') != 'warmup';
      `,
        [exerciseId]
      );

      return result?.max_weight || 0;
    } catch (err) {
      console.error('Erro ao buscar PR do exercício:', err);
      return 0;
    }
  },

  // --- LISTAR EXERCÍCIOS COM HISTÓRICO REGISTRADO (E TODOS OS CADASTRADOS) ---
  getExercisesForProgress: (): {
    id: number;
    name: string;
    category: string;
    has_logs: boolean;
  }[] => {
    try {
      ensureLogsAndBodyWeightSchema();
      return db
        .getAllSync<{ id: number; name: string; category: string; has_logs: number }>(
          `
        SELECT 
          e.id,
          e.name,
          e.category,
          CASE WHEN COUNT(el.id) > 0 THEN 1 ELSE 0 END as has_logs
        FROM exercises e
        LEFT JOIN exercise_logs el 
          ON e.id = el.exercise_id 
          AND el.weight_kg > 0
          AND COALESCE(el.set_type, 'normal') != 'warmup'
        GROUP BY e.id
        ORDER BY has_logs DESC, e.name ASC;
      `
        )
        .map((row) => ({
          id: row.id,
          name: row.name,
          category: row.category,
          has_logs: row.has_logs === 1,
        }));
    } catch (err) {
      console.error('Erro ao listar exercícios para progresso:', err);
      return [];
    }
  },

  // --- OBTER HISTÓRICO DE EVOLUÇÃO (DESCONSIDERA AQUECIMENTO EM PR/1RM) ---
  getExerciseProgressHistory: (exerciseId: number): ExerciseProgressPoint[] => {
    try {
      ensureLogsAndBodyWeightSchema();
      const rows = db.getAllSync<{
        session_id: number;
        date: string;
        weight_kg: number;
        reps_completed: number;
        set_type?: string | null;
      }>(
        `
        SELECT 
          el.session_id,
          ws.start_time as date,
          el.weight_kg,
          el.reps_completed,
          el.set_type
        FROM exercise_logs el
        INNER JOIN workout_sessions ws ON el.session_id = ws.id
        WHERE el.exercise_id = ? 
          AND el.weight_kg > 0
          AND COALESCE(el.set_type, 'normal') != 'warmup'
        ORDER BY ws.start_time ASC, el.id ASC;
      `,
        [exerciseId]
      );

      const sessionMap = new Map<number, ExerciseProgressPoint>();

      rows.forEach((row) => {
        const reps = row.reps_completed || 1;
        const raw1RM = reps === 1 ? row.weight_kg : row.weight_kg * (1 + reps / 30);
        const rounded1RM = Math.round(raw1RM * 10) / 10;
        const setVolume = row.weight_kg * reps;

        const existing = sessionMap.get(row.session_id);

        if (!existing) {
          sessionMap.set(row.session_id, {
            session_id: row.session_id,
            date: row.date,
            max_weight: row.weight_kg,
            best_reps: reps,
            estimated_1rm: rounded1RM,
            total_volume: setVolume,
          });
        } else {
          if (row.weight_kg > existing.max_weight) {
            existing.max_weight = row.weight_kg;
            existing.best_reps = reps;
          } else if (row.weight_kg === existing.max_weight && reps > existing.best_reps) {
            existing.best_reps = reps;
          }

          if (rounded1RM > existing.estimated_1rm) {
            existing.estimated_1rm = rounded1RM;
          }

          existing.total_volume += setVolume;
        }
      });

      return Array.from(sessionMap.values());
    } catch (err) {
      console.error('Erro ao calcular histórico de progresso:', err);
      return [];
    }
  },
};