import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import {
  db,
  syncDefaultExercisesCatalog,
  syncDefaultExercisesInCurrentTx,
} from '../database/db';
import { localDbService } from '../services/localDbService';
import { settingsService } from '../services/settingsService';

jest.mock('../database/db', () => ({
  db: {
    execSync: jest.fn(),
    runSync: jest.fn(),
    getFirstSync: jest.fn(),
    getAllSync: jest.fn(),
    withTransactionSync: jest.fn((fn: () => void) => fn()),
  },
  syncDefaultExercisesCatalog: jest.fn(() => 0),
  syncDefaultExercisesInCurrentTx: jest.fn(),
}));

jest.mock('../services/settingsService', () => ({
  settingsService: {
    getSettings: jest.fn(() => ({
      athleteName: 'Atleta',
      weeklyGoal: 4,
      defaultRestSeconds: 60,
      autoStartRestTimer: true,
      soundAlertEnabled: true,
      vibrationAlertEnabled: true,
      weightUnit: 'kg',
      oneRmFormula: 'epley',
      language: 'pt-BR',
    })),
    calculateEstimated1RM: jest.fn(
      (weight: number, reps: number) => Math.round(weight * (1 + reps / 30) * 10) / 10
    ),
  },
}));

const mockedDb = db as unknown as {
  execSync: jest.Mock;
  runSync: jest.Mock;
  getFirstSync: jest.Mock;
  getAllSync: jest.Mock;
  withTransactionSync: jest.Mock;
};

describe('localDbService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedDb.withTransactionSync.mockImplementation((fn: unknown) => (fn as () => void)());
  });

  describe('importDatabaseJSON e exportDatabaseJSON (backup transacional)', () => {
    it('rejeita payloads inválidos antes de tocar no SQLite', () => {
      expect(localDbService.importDatabaseJSON(null).success).toBe(false);
      expect(localDbService.importDatabaseJSON({ exercises: [] }).success).toBe(false);
      expect(
        localDbService.importDatabaseJSON({
          exercises: [{ id: 1, name: '', category: 'Peito' }],
        }).success
      ).toBe(false);
      expect(
        localDbService.importDatabaseJSON({
          exercises: [{ id: 1, name: 'Supino', category: 'Peito' }],
          exercise_logs: [
            {
              id: 1,
              session_id: 1,
              exercise_id: 1,
              set_number: 1,
              reps_completed: 10,
              weight_kg: 'invalido',
            },
          ],
        }).success
      ).toBe(false);

      expect(mockedDb.withTransactionSync).not.toHaveBeenCalled();
      expect(mockedDb.runSync).not.toHaveBeenCalled();
    });

    it('restaura backup válido em transação única e sincroniza catálogo padrão', () => {
      const result = localDbService.importDatabaseJSON({
        version: 4,
        exportedAt: '2026-12-13T10:00:00.000Z',
        exercises: [
          {
            id: 1,
            name: 'Supino Reto',
            category: 'Peito',
            equipment: 'Barra',
            is_custom: 0,
          },
        ],
        routines: [{ id: 10, name: 'Treino A', description: 'Peito e Tríceps' }],
        routine_exercises: [
          {
            id: 100,
            routine_id: 10,
            exercise_id: 1,
            target_sets: 4,
            target_reps: '8-10',
            rest_time_seconds: 90,
            order_index: 1,
          },
        ],
        workout_sessions: [
          {
            id: 50,
            routine_id: 10,
            routine_name: 'Treino A',
            start_time: '2026-12-10T08:00:00.000Z',
            end_time: '2026-12-10T08:55:00.000Z',
          },
        ],
        exercise_logs: [
          {
            id: 500,
            session_id: 50,
            exercise_id: 1,
            exercise_name: 'Supino Reto',
            set_number: 1,
            reps_completed: 10,
            weight_kg: 80,
            set_type: 'normal',
          },
        ],
        body_weight_logs: [
          { id: 1, date: '2026-12-10T07:00:00.000Z', weight_kg: 78.5, notes: 'Jejum' },
        ],
      });

      expect(result).toEqual({ success: true });
      expect(mockedDb.execSync).toHaveBeenCalledWith('PRAGMA foreign_keys = OFF;');
      expect(mockedDb.execSync).toHaveBeenCalledWith('PRAGMA foreign_keys = ON;');
      expect(mockedDb.withTransactionSync).toHaveBeenCalledTimes(1);
      expect(syncDefaultExercisesInCurrentTx).toHaveBeenCalledTimes(1);
    });

    it('reabilita foreign_keys e retorna erro amigável se a transação falhar', () => {
      const consoleErrorSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => {});

      mockedDb.withTransactionSync.mockImplementationOnce(() => {
        throw new Error('SQLITE_CONSTRAINT');
      });

      const result = localDbService.importDatabaseJSON({
        exercises: [{ id: 1, name: 'Supino Reto', category: 'Peito' }],
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('preservados');
      expect(mockedDb.execSync).toHaveBeenLastCalledWith('PRAGMA foreign_keys = ON;');

      consoleErrorSpy.mockRestore();
    });

    it('exporta todas as tabelas no formato v4', () => {
      mockedDb.getAllSync.mockReturnValue([]);

      const exported = localDbService.exportDatabaseJSON();
      expect(exported.version).toBe(4);
      expect(Array.isArray(exported.exercises)).toBe(true);
      expect(Array.isArray(exported.body_weight_logs)).toBe(true);
    });
  });

  describe('saveWorkoutSession e rascunho ativo', () => {
    it('bloqueia salvamento de sessão sem séries concluídas', () => {
      expect(() =>
        localDbService.saveWorkoutSession(
          1,
          'Treino A',
          '2026-12-13T10:00:00.000Z',
          '2026-12-13T10:45:00.000Z',
          []
        )
      ).toThrow('Não é possível salvar uma sessão sem séries concluídas.');
    });

    it('grava sessão, normaliza set_type e limpa active_workout_draft na mesma transação', () => {
      mockedDb.runSync.mockReturnValueOnce({ lastInsertRowId: 99 });

      localDbService.saveWorkoutSession(
        1,
        'Treino A',
        '2026-12-13T10:00:00.000Z',
        '2026-12-13T10:45:00.000Z',
        [
          {
            exercise_id: 5,
            exercise_name: 'Agachamento Livre',
            set_number: 1,
            reps_completed: 8,
            weight_kg: 100,
            set_type: 'invalid_type' as any,
          },
        ]
      );

      expect(mockedDb.withTransactionSync).toHaveBeenCalledTimes(1);
      expect(mockedDb.runSync).toHaveBeenNthCalledWith(
        2,
        expect.stringContaining('INSERT INTO exercise_logs'),
        [99, 5, 'Agachamento Livre', 1, 8, 100, 'normal']
      );
      expect(mockedDb.runSync).toHaveBeenNthCalledWith(
        3,
        'DELETE FROM active_workout_draft WHERE id = 1;'
      );
    });

    it('salva, lê e remove o rascunho de treino ativo', () => {
      localDbService.saveActiveWorkoutDraft({
        routineId: 7,
        routineName: 'Pull Day',
        startedAtMs: 1700000000000,
        draftJson: '{"unit":"kg"}',
      });

      expect(mockedDb.runSync).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO active_workout_draft'),
        [7, 'Pull Day', 1700000000000, '{"unit":"kg"}', expect.any(String)]
      );

      mockedDb.getFirstSync.mockReturnValueOnce({
        routine_id: 7,
        routine_name: 'Pull Day',
        started_at_ms: 1700000000000,
        draft_json: '{"unit":"kg"}',
        updated_at: '2026-12-13T11:00:00.000Z',
      });

      expect(localDbService.getActiveWorkoutDraft()).toEqual({
        routineId: 7,
        routineName: 'Pull Day',
        startedAtMs: 1700000000000,
        draftJson: '{"unit":"kg"}',
        updatedAt: '2026-12-13T11:00:00.000Z',
      });

      localDbService.clearActiveWorkoutDraft();
      expect(mockedDb.runSync).toHaveBeenLastCalledWith(
        'DELETE FROM active_workout_draft WHERE id = 1;'
      );
    });
  });

  describe('rotinas, exclusão segura e progressão', () => {
    it('agrupa exercícios nas rotinas em 2 queries sem N+1', () => {
      mockedDb.getAllSync
        .mockReturnValueOnce([
          { id: 1, name: 'Upper', description: 'Superiores' },
          { id: 2, name: 'Lower', description: 'Inferiores' },
        ])
        .mockReturnValueOnce([
          {
            id: 10,
            routine_id: 1,
            exercise_id: 100,
            target_sets: 3,
            target_reps: '10',
            rest_time_seconds: 60,
            exercise_name: 'Supino Reto',
            exercise_category: 'Peito',
          },
        ]);

      const routines = localDbService.getRoutines();
      expect(mockedDb.getAllSync).toHaveBeenCalledTimes(2);
      expect(routines[0].exercises).toHaveLength(1);
      expect(routines[0].exercises[0].exercise_details.name).toBe('Supino Reto');
      expect(routines[1].exercises).toEqual([]);
    });

    it('impede exclusão de exercício vinculado a rotina ativa', () => {
      mockedDb.getFirstSync.mockReturnValueOnce({ count: 2 });

      const res = localDbService.deleteExercise(10);
      expect(res.success).toBe(false);
      expect(mockedDb.runSync).not.toHaveBeenCalled();
    });

    it('busca PR ignorando séries de aquecimento e agrega histórico por sessão', () => {
      mockedDb.getFirstSync.mockReturnValueOnce({ max_weight: 110 });
      expect(localDbService.getExercisePR(5)).toBe(110);
      expect(mockedDb.getFirstSync).toHaveBeenCalledWith(
        expect.stringContaining("COALESCE(set_type, 'normal') != 'warmup'"),
        [5]
      );

      mockedDb.getAllSync.mockReturnValueOnce([
        {
          session_id: 12,
          date: '2026-12-10T09:00:00.000Z',
          weight_kg: 80,
          reps_completed: 10,
          set_type: 'normal',
        },
        {
          session_id: 12,
          date: '2026-12-10T09:00:00.000Z',
          weight_kg: 90,
          reps_completed: 6,
          set_type: 'failure',
        },
      ]);

      const history = localDbService.getExerciseProgressHistory(5);
      expect(settingsService.calculateEstimated1RM).toHaveBeenCalledTimes(2);
      expect(history).toEqual([
        {
          session_id: 12,
          date: '2026-12-10T09:00:00.000Z',
          max_weight: 90,
          best_reps: 6,
          estimated_1rm: 108,
          total_volume: 1340,
        },
      ]);
    });

    it('delega sincronização do catálogo para syncDefaultExercisesCatalog', () => {
      (syncDefaultExercisesCatalog as jest.Mock).mockReturnValueOnce(3);
      expect(localDbService.syncDefaultExercises()).toBe(3);
    });
  });
});