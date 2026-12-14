import {
  db,
  CATALOG_VERSION,
  syncDefaultExercisesCatalog,
  syncDefaultExercisesInCurrentTx,
} from '../database/db';
import { settingsService } from './settingsService';

export type SetType = 'normal' | 'warmup' | 'dropset' | 'failure';

export const MAX_SUPPORTED_BACKUP_VERSION = 5;

export interface Exercise {
  id: number;
  name: string;
  category: string;
  equipment?: string;
  target_muscle?: string;
  instructions?: string;
  gif_url?: string | null;
  is_custom?: number;
  catalog_key?: string | null;
  user_modified?: number;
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

export interface ActiveWorkoutDraft {
  routineId: number;
  routineName: string;
  startedAtMs: number;
  draftJson: string;
  updatedAt: string;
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

export interface BackupRoutineRecord {
  id: number;
  name: string;
  description?: string;
}

export interface BackupRoutineExerciseRecord {
  id: number;
  routine_id: number;
  exercise_id: number;
  target_sets?: number;
  target_reps?: string;
  rest_time_seconds?: number;
  order_index?: number;
}

export interface BackupWorkoutSessionRecord {
  id: number;
  routine_id?: number | null;
  routine_name?: string;
  start_time: string;
  end_time: string;
}

export interface BackupExerciseLogRecord {
  id: number;
  session_id: number;
  exercise_id: number;
  exercise_name?: string;
  set_number: number;
  reps_completed: number;
  weight_kg: number;
  set_type?: string | null;
}

export interface BackupData {
  version: number;
  exportedAt: string;
  exercises: Exercise[];
  routines: BackupRoutineRecord[];
  routine_exercises: BackupRoutineExerciseRecord[];
  workout_sessions: BackupWorkoutSessionRecord[];
  exercise_logs: BackupExerciseLogRecord[];
  body_weight_logs?: BodyWeightLog[];
}

export interface ImportBackupResult {
  success: boolean;
  error?: string;
}

export interface ExerciseProgressPoint {
  session_id: number;
  date: string;
  max_weight: number;
  best_reps: number;
  estimated_1rm: number;
  total_volume: number;
}

const normalizeSetType = (raw?: string | null): SetType => {
  if (raw === 'warmup' || raw === 'dropset' || raw === 'failure') {
    return raw;
  }
  return 'normal';
};

const isFiniteInt = (val: unknown): val is number =>
  typeof val === 'number' && Number.isFinite(val) && Number.isInteger(val);

const isFiniteNumber = (val: unknown): val is number =>
  typeof val === 'number' && Number.isFinite(val);

const isNonEmptyString = (val: unknown): val is string =>
  typeof val === 'string' && val.trim().length > 0;

const isValidDateString = (val: unknown): val is string =>
  isNonEmptyString(val) && !Number.isNaN(Date.parse(val));

/**
 * Valida estruturalmente, referencialmente e por faixa de valores o payload de backup
 * antes de iniciar qualquer escrita no SQLite.
 */
export const validateBackupPayload = (
  backup: unknown
): { valid: boolean; error?: string } => {
  if (!backup || typeof backup !== 'object') {
    return { valid: false, error: 'O arquivo JSON não contém um objeto de backup válido.' };
  }

  const data = backup as Record<string, unknown>;

  // 1. Validação de versão (aceita 1..5; rejeita > 5)
  if (!isFiniteInt(data.version) || data.version < 1) {
    return {
      valid: false,
      error: 'A versão do arquivo de backup é inválida ou está ausente.',
    };
  }
  if (data.version > MAX_SUPPORTED_BACKUP_VERSION) {
    return {
      valid: false,
      error: 'Este backup foi criado por uma versão mais nova do app',
    };
  }

  if (data.exportedAt !== undefined && !isValidDateString(data.exportedAt)) {
    return {
      valid: false,
      error: 'A data de exportação do backup é inválida.',
    };
  }

  // 2. Exercícios + unicidade de IDs
  if (!Array.isArray(data.exercises) || data.exercises.length === 0) {
    return {
      valid: false,
      error: 'O backup precisa conter uma lista válida de exercícios.',
    };
  }

  const exerciseIds = new Set<number>();
  for (const rawEx of data.exercises) {
    if (!rawEx || typeof rawEx !== 'object') {
      return {
        valid: false,
        error: 'Existem exercícios com campos obrigatórios inválidos no arquivo.',
      };
    }
    const ex = rawEx as Record<string, unknown>;
    if (
      !isFiniteInt(ex.id) ||
      !isNonEmptyString(ex.name) ||
      !isNonEmptyString(ex.category)
    ) {
      return {
        valid: false,
        error: 'Existem exercícios com campos obrigatórios inválidos no arquivo.',
      };
    }
    if (exerciseIds.has(ex.id)) {
      return {
        valid: false,
        error: `Existem exercícios com ID duplicado (${ex.id}) no arquivo de backup.`,
      };
    }
    exerciseIds.add(ex.id);
  }

  // 3. Rotinas + unicidade de IDs
  const routineIds = new Set<number>();
  if (data.routines !== undefined) {
    if (!Array.isArray(data.routines)) {
      return { valid: false, error: 'A lista de rotinas do backup está corrompida.' };
    }
    for (const rawR of data.routines) {
      if (!rawR || typeof rawR !== 'object') {
        return { valid: false, error: 'Existem rotinas inválidas no arquivo de backup.' };
      }
      const r = rawR as Record<string, unknown>;
      if (!isFiniteInt(r.id) || !isNonEmptyString(r.name)) {
        return { valid: false, error: 'Existem rotinas inválidas no arquivo de backup.' };
      }
      if (routineIds.has(r.id)) {
        return {
          valid: false,
          error: `Existem rotinas com ID duplicado (${r.id}) no arquivo de backup.`,
        };
      }
      routineIds.add(r.id);
    }
  }

  // 4. Exercícios das rotinas + unicidade + FKs (routine_id e exercise_id)
  const routineExerciseIds = new Set<number>();
  if (data.routine_exercises !== undefined) {
    if (!Array.isArray(data.routine_exercises)) {
      return {
        valid: false,
        error: 'A lista de exercícios das rotinas está corrompida.',
      };
    }
    for (const rawRe of data.routine_exercises) {
      if (!rawRe || typeof rawRe !== 'object') {
        return {
          valid: false,
          error: 'Existem vínculos de rotina inválidos no arquivo de backup.',
        };
      }
      const re = rawRe as Record<string, unknown>;
      if (
        !isFiniteInt(re.id) ||
        !isFiniteInt(re.routine_id) ||
        !isFiniteInt(re.exercise_id)
      ) {
        return {
          valid: false,
          error: 'Existem vínculos de rotina inválidos no arquivo de backup.',
        };
      }
      if (routineExerciseIds.has(re.id)) {
        return {
          valid: false,
          error: `Existem vínculos de rotina com ID duplicado (${re.id}) no backup.`,
        };
      }
      routineExerciseIds.add(re.id);

      if (!routineIds.has(re.routine_id)) {
        return {
          valid: false,
          error: `Vínculo de rotina (${re.id}) referencia uma rotina inexistente (${re.routine_id}).`,
        };
      }
      if (!exerciseIds.has(re.exercise_id)) {
        return {
          valid: false,
          error: `Vínculo de rotina (${re.id}) referencia um exercício inexistente (${re.exercise_id}).`,
        };
      }
    }
  }

  // 5. Sessões de treino + unicidade + FK routine_id (null ou existente) + datas
  const sessionIds = new Set<number>();
  if (data.workout_sessions !== undefined) {
    if (!Array.isArray(data.workout_sessions)) {
      return { valid: false, error: 'O histórico de sessões do backup está corrompido.' };
    }
    for (const rawWs of data.workout_sessions) {
      if (!rawWs || typeof rawWs !== 'object') {
        return { valid: false, error: 'Existem sessões de treino inválidas no backup.' };
      }
      const ws = rawWs as Record<string, unknown>;
      if (
        !isFiniteInt(ws.id) ||
        !isValidDateString(ws.start_time) ||
        !isValidDateString(ws.end_time)
      ) {
        return {
          valid: false,
          error: 'Existem sessões de treino com ID ou data inválida no backup.',
        };
      }
      if (sessionIds.has(ws.id)) {
        return {
          valid: false,
          error: `Existem sessões de treino com ID duplicado (${ws.id}) no backup.`,
        };
      }
      sessionIds.add(ws.id);

      if (ws.routine_id !== null && ws.routine_id !== undefined) {
        if (!isFiniteInt(ws.routine_id) || !routineIds.has(ws.routine_id)) {
          return {
            valid: false,
            error: `A sessão de treino (${ws.id}) referencia uma rotina inexistente (${String(ws.routine_id)}).`,
          };
        }
      }
    }
  }

  // 6. Séries executadas + unicidade + FK session_id + faixas de valores
  const exerciseLogIds = new Set<number>();
  if (data.exercise_logs !== undefined) {
    if (!Array.isArray(data.exercise_logs)) {
      return { valid: false, error: 'Os registros de séries do backup estão corrompidos.' };
    }
    for (const rawEl of data.exercise_logs) {
      if (!rawEl || typeof rawEl !== 'object') {
        return { valid: false, error: 'Existem séries inválidas no arquivo de backup.' };
      }
      const el = rawEl as Record<string, unknown>;
      if (
        !isFiniteInt(el.id) ||
        !isFiniteInt(el.session_id) ||
        !isFiniteInt(el.exercise_id) ||
        !isFiniteInt(el.set_number) ||
        !isFiniteInt(el.reps_completed) ||
        !isFiniteNumber(el.weight_kg)
      ) {
        return { valid: false, error: 'Existem séries inválidas no arquivo de backup.' };
      }
      if (exerciseLogIds.has(el.id)) {
        return {
          valid: false,
          error: `Existem séries com ID duplicado (${el.id}) no arquivo de backup.`,
        };
      }
      exerciseLogIds.add(el.id);

      if (!sessionIds.has(el.session_id)) {
        return {
          valid: false,
          error: `A série (${el.id}) pertence a uma sessão inexistente (${el.session_id}).`,
        };
      }
      if (el.set_number < 1) {
        return {
          valid: false,
          error: `Número de série inválido (${el.set_number}) no registro ${el.id}.`,
        };
      }
      if (el.reps_completed < 0) {
        return {
          valid: false,
          error: `Repetições negativas (${el.reps_completed}) no registro ${el.id}.`,
        };
      }
      if (el.weight_kg < 0) {
        return {
          valid: false,
          error: `Carga negativa (${el.weight_kg}) no registro ${el.id}.`,
        };
      }
    }
  }

  // 7. Peso corporal + unicidade + data válida + faixa weight_kg >= 0
  const bodyWeightIds = new Set<number>();
  if (data.body_weight_logs !== undefined) {
    if (!Array.isArray(data.body_weight_logs)) {
      return { valid: false, error: 'Os registros de peso corporal estão corrompidos.' };
    }
    for (const rawBw of data.body_weight_logs) {
      if (!rawBw || typeof rawBw !== 'object') {
        return {
          valid: false,
          error: 'Existem registros de peso corporal inválidos no backup.',
        };
      }
      const bw = rawBw as Record<string, unknown>;
      if (
        !isFiniteInt(bw.id) ||
        !isValidDateString(bw.date) ||
        !isFiniteNumber(bw.weight_kg)
      ) {
        return {
          valid: false,
          error: 'Existem registros de peso corporal com data ou valor inválido no backup.',
        };
      }
      if (bodyWeightIds.has(bw.id)) {
        return {
          valid: false,
          error: `Existem registros de peso corporal com ID duplicado (${bw.id}) no backup.`,
        };
      }
      bodyWeightIds.add(bw.id);

      if (bw.weight_kg < 0) {
        return {
          valid: false,
          error: `Peso corporal negativo (${bw.weight_kg}) no registro ${bw.id}.`,
        };
      }
    }
  }

  return { valid: true };
};

export const localDbService = {
  // --- SINCRONIZAÇÃO IDEMPOTENTE DO CATÁLOGO PADRÃO ---
  syncDefaultExercises: (): number => {
    try {
      return syncDefaultExercisesCatalog();
    } catch (err) {
      console.error('Erro ao sincronizar catálogo de exercícios:', err);
      return 0;
    }
  },

  // --- EXERCÍCIOS (LEITURA PURA, SEM SIDE-EFFECT DE ESCRITA) ---
  getExercises: (): Exercise[] => {
    try {
      return db.getAllSync<Exercise>('SELECT * FROM exercises ORDER BY name ASC;');
    } catch (err) {
      console.error('Erro em getExercises:', err);
      return [];
    }
  },

  getExerciseById: (id: number): Exercise | null => {
    try {
      const row = db.getFirstSync<Exercise>('SELECT * FROM exercises WHERE id = ?;', [id]);
      return row ?? null;
    } catch (err) {
      console.error('Erro em getExerciseById:', err);
      return null;
    }
  },

  updateExerciseGif: (id: number, gifUrl: string | null): boolean => {
    try {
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
      const res = db.runSync(
        `INSERT INTO exercises (
          name, category, equipment, target_muscle, instructions, is_custom, catalog_key, user_modified
        ) VALUES (?, ?, ?, ?, ?, 1, NULL, 0);`,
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

  // --- ROTINAS (2 QUERIES SEM N+1) ---
  getRoutines: (): Routine[] => {
    try {
      const routines = db.getAllSync<WorkoutRoutineRow>(
        'SELECT * FROM workout_routines ORDER BY id DESC;'
      );

      if (routines.length === 0) return [];

      const allRoutineExercises = db.getAllSync<RoutineExerciseRow>(`
        SELECT re.id, re.routine_id, re.exercise_id, re.target_sets, re.target_reps, re.rest_time_seconds,
               e.name as exercise_name, e.category as exercise_category
        FROM routine_exercises re
        JOIN exercises e ON re.exercise_id = e.id
        ORDER BY re.routine_id ASC, re.order_index ASC, re.id ASC;
      `);

      const exercisesByRoutine = new Map<number, RoutineExercise[]>();

      for (const ex of allRoutineExercises) {
        const mapped: RoutineExercise = {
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
        };

        const list = exercisesByRoutine.get(ex.routine_id);
        if (list) {
          list.push(mapped);
        } else {
          exercisesByRoutine.set(ex.routine_id, [mapped]);
        }
      }

      return routines.map(
        (r: WorkoutRoutineRow): Routine => ({
          id: r.id,
          name: r.name,
          description: r.description,
          exercises: exercisesByRoutine.get(r.id) ?? [],
        })
      );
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
        ORDER BY re.order_index ASC, re.id ASC;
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
        [name.trim(), description.trim()]
      );
      return res.lastInsertRowId;
    } catch (err) {
      console.error('Erro em createRoutine:', err);
      throw err;
    }
  },

  deleteRoutine: (id: number) => {
    try {
      db.withTransactionSync(() => {
        db.runSync('DELETE FROM routine_exercises WHERE routine_id = ?;', [id]);
        db.runSync('DELETE FROM workout_routines WHERE id = ?;', [id]);
      });
    } catch (err) {
      console.error('Erro em deleteRoutine:', err);
      throw err;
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
      db.withTransactionSync(() => {
        const maxRes = db.getFirstSync<{ max_order: number | null }>(
          'SELECT MAX(order_index) as max_order FROM routine_exercises WHERE routine_id = ?;',
          [routineId]
        );
        const orderIndex = (maxRes?.max_order || 0) + 1;

        db.runSync(
          `
          INSERT INTO routine_exercises (routine_id, exercise_id, target_sets, target_reps, rest_time_seconds, order_index)
          VALUES (?, ?, ?, ?, ?, ?);
        `,
          [routineId, exerciseId, targetSets, targetReps, restTimeSeconds, orderIndex]
        );
      });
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

  // --- RASCUNHO DE TREINO ATIVO (PERSISTÊNCIA CONTRA FECHAMENTO DO APP) ---
  getActiveWorkoutDraft: (): ActiveWorkoutDraft | null => {
    try {
      const row = db.getFirstSync<{
        routine_id: number;
        routine_name: string;
        started_at_ms: number;
        draft_json: string;
        updated_at: string;
      }>('SELECT * FROM active_workout_draft WHERE id = 1;');

      if (!row) return null;

      return {
        routineId: row.routine_id,
        routineName: row.routine_name,
        startedAtMs: row.started_at_ms,
        draftJson: row.draft_json,
        updatedAt: row.updated_at,
      };
    } catch (err) {
      console.error('Erro ao ler rascunho de treino ativo:', err);
      return null;
    }
  },

  saveActiveWorkoutDraft: (draft: {
    routineId: number;
    routineName: string;
    startedAtMs: number;
    draftJson: string;
  }): void => {
    try {
      db.runSync(
        `INSERT INTO active_workout_draft (id, routine_id, routine_name, started_at_ms, draft_json, updated_at)
         VALUES (1, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           routine_id = excluded.routine_id,
           routine_name = excluded.routine_name,
           started_at_ms = excluded.started_at_ms,
           draft_json = excluded.draft_json,
           updated_at = excluded.updated_at;`,
        [
          draft.routineId,
          draft.routineName,
          draft.startedAtMs,
          draft.draftJson,
          new Date().toISOString(),
        ]
      );
    } catch (err) {
      console.error('Erro ao salvar rascunho de treino ativo:', err);
    }
  },

  clearActiveWorkoutDraft: (): void => {
    try {
      db.runSync('DELETE FROM active_workout_draft WHERE id = 1;');
    } catch (err) {
      console.error('Erro ao limpar rascunho de treino ativo:', err);
    }
  },

  // --- SESSÕES E HISTÓRICO (TRANSACIONAL + 2 QUERIES SEM N+1) ---
  saveWorkoutSession: (
    routineId: number,
    routineName: string,
    startTime: string,
    endTime: string,
    logs: ExerciseLog[]
  ) => {
    if (!Array.isArray(logs) || logs.length === 0) {
      throw new Error('Não é possível salvar uma sessão sem séries concluídas.');
    }

    try {
      db.withTransactionSync(() => {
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

        // Remove atomicamente o rascunho do treino ao concluir o salvamento
        db.runSync('DELETE FROM active_workout_draft WHERE id = 1;');
      });
    } catch (err) {
      console.error('Erro em saveWorkoutSession:', err);
      throw err;
    }
  },

  getWorkoutSessions: (): WorkoutSession[] => {
    try {
      const sessions = db.getAllSync<WorkoutSessionRow>(
        'SELECT * FROM workout_sessions ORDER BY start_time DESC, id DESC;'
      );

      if (sessions.length === 0) return [];

      const allLogs = db.getAllSync<ExerciseLogRow>(
        'SELECT * FROM exercise_logs ORDER BY session_id ASC, set_number ASC, id ASC;'
      );

      const logsBySession = new Map<number, ExerciseLog[]>();

      for (const l of allLogs) {
        const mapped: ExerciseLog = {
          id: l.id,
          exercise_id: l.exercise_id,
          exercise_name: l.exercise_name,
          set_number: l.set_number,
          reps_completed: l.reps_completed,
          weight_kg: l.weight_kg,
          set_type: normalizeSetType(l.set_type),
        };

        const list = logsBySession.get(l.session_id);
        if (list) {
          list.push(mapped);
        } else {
          logsBySession.set(l.session_id, [mapped]);
        }
      }

      return sessions.map(
        (s: WorkoutSessionRow): WorkoutSession => ({
          id: s.id,
          routine_id: s.routine_id,
          routine_name: s.routine_name,
          start_time: s.start_time,
          end_time: s.end_time,
          logs: logsBySession.get(s.id) ?? [],
        })
      );
    } catch (err) {
      console.error('Erro em getWorkoutSessions:', err);
      return [];
    }
  },

  getWorkoutSessionById: (sessionId: number): WorkoutSession | null => {
    try {
      const session = db.getFirstSync<WorkoutSessionRow>(
        'SELECT * FROM workout_sessions WHERE id = ?;',
        [sessionId]
      );
      if (!session) return null;

      const logs = db.getAllSync<ExerciseLogRow>(
        'SELECT * FROM exercise_logs WHERE session_id = ? ORDER BY set_number ASC, id ASC;',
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
          ORDER BY ws.start_time DESC, el.set_number ASC, el.id ASC;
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
          ORDER BY ws.start_time DESC, el.set_number ASC, el.id ASC;
        `
          )
          .map((row) => ({ ...row, set_type: normalizeSetType(row.set_type) }));
      }
    } catch (err) {
      console.error('Erro em getExerciseProgression:', err);
      return [];
    }
  },

  // --- BUSCA HISTÓRICO DA ÚLTIMA SESSÃO CRONOLÓGICA DE UM EXERCÍCIO ---
  getLastPerformanceForExercise: (exerciseId: number): ExerciseLog[] => {
    try {
      const lastSession = db.getFirstSync<{ session_id: number }>(
        `
        SELECT el.session_id
        FROM exercise_logs el
        INNER JOIN workout_sessions ws ON el.session_id = ws.id
        WHERE el.exercise_id = ?
        ORDER BY ws.start_time DESC, ws.id DESC
        LIMIT 1;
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
        ORDER BY set_number ASC, id ASC;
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
      const session = db.getFirstSync<WorkoutSessionRow>(
        'SELECT * FROM workout_sessions ORDER BY start_time DESC, id DESC LIMIT 1;'
      );
      if (!session) return null;

      const logs = db.getAllSync<ExerciseLogRow>(
        'SELECT * FROM exercise_logs WHERE session_id = ? ORDER BY set_number ASC, id ASC;',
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
      db.runSync('DELETE FROM body_weight_logs WHERE id = ?;', [id]);
      return true;
    } catch (err) {
      console.error('Erro ao remover registro de peso corporal:', err);
      return false;
    }
  },

  // --- ATUALIZAR EXERCÍCIO (MARCA user_modified = 1 PARA PROTEGER CONTRA SYNC) ---
  updateExercise: (
    id: number,
    name: string,
    category: string,
    equipment?: string
  ): boolean => {
    try {
      if (equipment !== undefined) {
        db.runSync(
          'UPDATE exercises SET name = ?, category = ?, equipment = ?, user_modified = 1 WHERE id = ?;',
          [name.trim(), category.trim(), equipment.trim(), id]
        );
      } else {
        db.runSync(
          'UPDATE exercises SET name = ?, category = ?, user_modified = 1 WHERE id = ?;',
          [name.trim(), category.trim(), id]
        );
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

  // --- BACKUP & RESTAURAÇÃO DE DADOS (TRANSACIONAL, REFERENCIAL E VALIDADO) ---
  exportDatabaseJSON: (): BackupData => {
    try {
      const safeQuery = <T>(query: string): T[] => {
        try {
          return db.getAllSync<T>(query) || [];
        } catch (e) {
          console.warn(`Aviso ao ler tabela (${query}):`, e);
          return [];
        }
      };

      const exercises = safeQuery<Exercise>('SELECT * FROM exercises ORDER BY id ASC;');
      const routines = safeQuery<BackupRoutineRecord>(
        'SELECT * FROM workout_routines ORDER BY id ASC;'
      );
      const routine_exercises = safeQuery<BackupRoutineExerciseRecord>(
        'SELECT * FROM routine_exercises ORDER BY id ASC;'
      );
      const workout_sessions = safeQuery<BackupWorkoutSessionRecord>(
        'SELECT * FROM workout_sessions ORDER BY id ASC;'
      );
      const exercise_logs = safeQuery<BackupExerciseLogRecord>(
        'SELECT * FROM exercise_logs ORDER BY id ASC;'
      );
      const body_weight_logs = safeQuery<BodyWeightLog>(
        'SELECT * FROM body_weight_logs ORDER BY id ASC;'
      );

      return {
        version: MAX_SUPPORTED_BACKUP_VERSION,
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

  importDatabaseJSON: (backup: unknown): ImportBackupResult => {
    const validation = validateBackupPayload(backup);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    const data = backup as BackupData;

    try {
      db.execSync('PRAGMA foreign_keys = OFF;');
      try {
        db.withTransactionSync(() => {
          db.execSync(`
            DELETE FROM active_workout_draft;
            DELETE FROM body_weight_logs;
            DELETE FROM exercise_logs;
            DELETE FROM workout_sessions;
            DELETE FROM routine_exercises;
            DELETE FROM workout_routines;
            DELETE FROM exercises;
          `);

          for (const ex of data.exercises) {
            const catalogKey =
              typeof ex.catalog_key === 'string' && ex.catalog_key.trim().length > 0
                ? ex.catalog_key.trim()
                : null;
            const userModified = ex.user_modified ? 1 : 0;

            db.runSync(
              `INSERT INTO exercises (
                id, name, category, equipment, target_muscle, instructions, gif_url, is_custom, catalog_key, user_modified
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
              [
                ex.id,
                ex.name.trim(),
                ex.category.trim(),
                ex.equipment || 'Livre',
                ex.target_muscle || '',
                ex.instructions || '',
                ex.gif_url ?? null,
                ex.is_custom ?? 0,
                catalogKey,
                userModified,
              ]
            );
          }

          if (Array.isArray(data.routines)) {
            for (const r of data.routines) {
              db.runSync(
                'INSERT INTO workout_routines (id, name, description) VALUES (?, ?, ?);',
                [r.id, r.name.trim(), r.description || '']
              );
            }
          }

          if (Array.isArray(data.routine_exercises)) {
            for (const re of data.routine_exercises) {
              db.runSync(
                'INSERT INTO routine_exercises (id, routine_id, exercise_id, target_sets, target_reps, rest_time_seconds, order_index) VALUES (?, ?, ?, ?, ?, ?, ?);',
                [
                  re.id,
                  re.routine_id,
                  re.exercise_id,
                  Number(re.target_sets) || 3,
                  String(re.target_reps || '10'),
                  Number(re.rest_time_seconds) || 60,
                  Number(re.order_index) || 1,
                ]
              );
            }
          }

          if (Array.isArray(data.workout_sessions)) {
            for (const ws of data.workout_sessions) {
              db.runSync(
                'INSERT INTO workout_sessions (id, routine_id, routine_name, start_time, end_time) VALUES (?, ?, ?, ?, ?);',
                [
                  ws.id,
                  ws.routine_id ?? null,
                  ws.routine_name || 'Treino',
                  ws.start_time,
                  ws.end_time,
                ]
              );
            }
          }

          if (Array.isArray(data.exercise_logs)) {
            for (const el of data.exercise_logs) {
              db.runSync(
                'INSERT INTO exercise_logs (id, session_id, exercise_id, exercise_name, set_number, reps_completed, weight_kg, set_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?);',
                [
                  el.id,
                  el.session_id,
                  el.exercise_id,
                  el.exercise_name || 'Exercício',
                  el.set_number,
                  el.reps_completed,
                  el.weight_kg,
                  normalizeSetType(el.set_type),
                ]
              );
            }
          }

          if (Array.isArray(data.body_weight_logs)) {
            for (const bw of data.body_weight_logs) {
              db.runSync(
                'INSERT INTO body_weight_logs (id, date, weight_kg, notes) VALUES (?, ?, ?, ?);',
                [bw.id, bw.date, bw.weight_kg, bw.notes || '']
              );
            }
          }

          // Garante que novos exercícios do catálogo padrão existam sem afetar os importados/editados
          syncDefaultExercisesInCurrentTx();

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

          // Checagem final de integridade referencial no SQLite antes do commit
          const fkViolations = db.getAllSync<Record<string, unknown>>(
            'PRAGMA foreign_key_check;'
          );
          if (Array.isArray(fkViolations) && fkViolations.length > 0) {
            throw new Error(
              'Falha na integridade referencial dos dados importados (PRAGMA foreign_key_check).'
            );
          }
        });
      } finally {
        db.execSync('PRAGMA foreign_keys = ON;');
      }

      return { success: true };
    } catch (err) {
      console.error('Erro transacional ao importar backup (rollback executado):', err);
      return {
        success: false,
        error:
          err instanceof Error && err.message.includes('integridade referencial')
            ? err.message
            : 'Falha ao gravar os dados do backup. Seus dados anteriores foram preservados.',
      };
    }
  },

  resetDatabaseData: (): boolean => {
    try {
      db.withTransactionSync(() => {
        db.execSync(`
          DELETE FROM active_workout_draft;
          DELETE FROM body_weight_logs;
          DELETE FROM exercise_logs;
          DELETE FROM workout_sessions;
          DELETE FROM routine_exercises;
          DELETE FROM workout_routines;
          DELETE FROM exercises;
        `);
        syncDefaultExercisesInCurrentTx();
      });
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
      let moved = false;

      db.withTransactionSync(() => {
        const exercises = db.getAllSync<{ id: number; order_index: number }>(
          `
          SELECT id, order_index FROM routine_exercises 
          WHERE routine_id = ? 
          ORDER BY order_index ASC, id ASC;
        `,
          [routineId]
        );

        const currentIndex = exercises.findIndex((e) => e.id === routineExerciseId);
        if (currentIndex === -1) return;

        const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
        if (targetIndex < 0 || targetIndex >= exercises.length) return;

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

        moved = true;
      });

      return moved;
    } catch (err) {
      console.error('Erro ao reordenar exercício:', err);
      return false;
    }
  },

  // --- OBTER RECORDE PESSOAL (PR - DESCONSIDERA AQUECIMENTO) ---
  getExercisePR: (exerciseId: number): number => {
    try {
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

  // --- OBTER HISTÓRICO DE EVOLUÇÃO (RESPEITA FÓRMULA 1RM CONFIGURADA) ---
  getExerciseProgressHistory: (exerciseId: number): ExerciseProgressPoint[] => {
    try {
      const formula = settingsService.getSettings().oneRmFormula;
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
        ORDER BY ws.start_time ASC, el.set_number ASC, el.id ASC;
      `,
        [exerciseId]
      );

      const sessionMap = new Map<number, ExerciseProgressPoint>();

      rows.forEach((row) => {
        const reps = row.reps_completed || 1;
        const rounded1RM = settingsService.calculateEstimated1RM(
          row.weight_kg,
          reps,
          formula
        );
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