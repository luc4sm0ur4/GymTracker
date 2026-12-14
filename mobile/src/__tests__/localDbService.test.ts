import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { db } from '../database/db';
import {
  localDbService,
  validateBackupPayload,
  MAX_SUPPORTED_BACKUP_VERSION,
} from '../services/localDbService';

jest.mock('../database/db', () => {
  const mockDb = {
    execSync: jest.fn(),
    runSync: jest.fn(() => ({ lastInsertRowId: 1, changes: 1 })),
    getFirstSync: jest.fn(),
    getAllSync: jest.fn(() => []),
    withTransactionSync: jest.fn((cb: () => void) => cb()),
  };
  return {
    db: mockDb,
    CATALOG_VERSION: 1,
    syncDefaultExercisesCatalog: jest.fn(() => 0),
    syncDefaultExercisesInCurrentTx: jest.fn(() => 0),
  };
});

jest.mock('../services/settingsService', () => ({
  settingsService: {
    getSettings: jest.fn(() => ({
      oneRmFormula: 'epley',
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
    mockedDb.getAllSync.mockReturnValue([]);
      mockedDb.withTransactionSync.mockImplementation((cb: unknown, ...args: unknown[]) => {
        if (typeof cb === 'function') {
          return (cb as (...args: unknown[]) => unknown)(...args);
        }
      });
  });

  describe('validateBackupPayload (v1-v5, integridade referencial e faixas)', () => {
    const validBaseBackup = {
      version: 4,
      exportedAt: '2026-12-10T10:00:00.000Z',
      exercises: [{ id: 1, name: 'Supino Reto', category: 'Peito' }],
      routines: [{ id: 10, name: 'Push A', description: '' }],
      routine_exercises: [
        {
          id: 100,
          routine_id: 10,
          exercise_id: 1,
          target_sets: 3,
          target_reps: '10',
          rest_time_seconds: 60,
          order_index: 1,
        },
      ],
      workout_sessions: [
        {
          id: 50,
          routine_id: 10,
          routine_name: 'Push A',
          start_time: '2026-12-10T10:00:00.000Z',
          end_time: '2026-12-10T10:45:00.000Z',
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
        {
          id: 1,
          date: '2026-12-10T08:00:00.000Z',
          weight_kg: 78.5,
        },
      ],
    };

    it('aceita backups válidos das versões 1 até a versão atual suportada', () => {
      for (let v = 1; v <= MAX_SUPPORTED_BACKUP_VERSION; v++) {
        expect(validateBackupPayload({ ...validBaseBackup, version: v })).toEqual({
          valid: true,
        });
      }
    });

    it('rejeita versão futura com a mensagem exigida', () => {
      const result = validateBackupPayload({
        ...validBaseBackup,
        version: MAX_SUPPORTED_BACKUP_VERSION + 1,
      });
      expect(result).toEqual({
        valid: false,
        error: 'Este backup foi criado por uma versão mais nova do app',
      });
    });

    it('rejeita registros órfãos em routine_exercises, workout_sessions e exercise_logs', () => {
      const orphanRoutineEx = validateBackupPayload({
        ...validBaseBackup,
        routine_exercises: [
          { id: 100, routine_id: 999, exercise_id: 1 },
        ],
      });
      expect(orphanRoutineEx.valid).toBe(false);

      const orphanSessionRoutine = validateBackupPayload({
        ...validBaseBackup,
        workout_sessions: [
          {
            id: 50,
            routine_id: 999,
            start_time: '2026-12-10T10:00:00.000Z',
            end_time: '2026-12-10T10:45:00.000Z',
          },
        ],
      });
      expect(orphanSessionRoutine.valid).toBe(false);

      const orphanLogSession = validateBackupPayload({
        ...validBaseBackup,
        exercise_logs: [
          {
            id: 500,
            session_id: 999,
            exercise_id: 1,
            set_number: 1,
            reps_completed: 10,
            weight_kg: 80,
          },
        ],
      });
      expect(orphanLogSession.valid).toBe(false);
    });

    it('rejeita valores fora de faixa e datas inválidas', () => {
      expect(
        validateBackupPayload({
          ...validBaseBackup,
          exercise_logs: [
            {
              id: 500,
              session_id: 50,
              exercise_id: 1,
              set_number: 1,
              reps_completed: 10,
              weight_kg: -5,
            },
          ],
        }).valid
      ).toBe(false);

      expect(
        validateBackupPayload({
          ...validBaseBackup,
          exercise_logs: [
            {
              id: 500,
              session_id: 50,
              exercise_id: 1,
              set_number: 0,
              reps_completed: 10,
              weight_kg: 50,
            },
          ],
        }).valid
      ).toBe(false);

      expect(
        validateBackupPayload({
          ...validBaseBackup,
          workout_sessions: [
            {
              id: 50,
              routine_id: null,
              start_time: 'data-invalida',
              end_time: '2026-12-10T10:45:00.000Z',
            },
          ],
        }).valid
      ).toBe(false);
    });
  });

  describe('importDatabaseJSON e exportDatabaseJSON (backup transacional)', () => {
    it('rejeita payload inválido antes de tocar no banco', () => {
      const result = localDbService.importDatabaseJSON({ version: 5, exercises: [] });
      expect(result.success).toBe(false);
      expect(mockedDb.withTransactionSync).not.toHaveBeenCalled();
    });

    it('restaura backup válido em transação única e sincroniza catálogo padrão', () => {
      const result = localDbService.importDatabaseJSON({
        version: 4,
        exportedAt: '2026-12-10T10:00:00.000Z',
        exercises: [{ id: 1, name: 'Supino Reto', category: 'Peito' }],
        routines: [{ id: 10, name: 'Push A', description: '' }],
        routine_exercises: [
          {
            id: 100,
            routine_id: 10,
            exercise_id: 1,
            target_sets: 3,
            target_reps: '10',
            rest_time_seconds: 60,
            order_index: 1,
          },
        ],
        workout_sessions: [
          {
            id: 50,
            routine_id: 10,
            routine_name: 'Push A',
            start_time: '2026-12-10T10:00:00.000Z',
            end_time: '2026-12-10T10:45:00.000Z',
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
      });

      expect(result).toEqual({ success: true });
      expect(mockedDb.execSync).toHaveBeenCalledWith('PRAGMA foreign_keys = OFF;');
      expect(mockedDb.execSync).toHaveBeenCalledWith('PRAGMA foreign_keys = ON;');
      expect(mockedDb.withTransactionSync).toHaveBeenCalledTimes(1);
    });

    it('reabilita foreign_keys e retorna erro amigável se a transação falhar', () => {
      const consoleErrorSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => {});

      mockedDb.withTransactionSync.mockImplementationOnce(() => {
        throw new Error('SQLITE_CONSTRAINT');
      });

      const result = localDbService.importDatabaseJSON({
        version: 5,
        exportedAt: '2026-12-10T10:00:00.000Z',
        exercises: [{ id: 1, name: 'Supino', category: 'Peito' }],
        routines: [],
        routine_exercises: [],
        workout_sessions: [],
        exercise_logs: [],
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('preservados');
      expect(mockedDb.execSync).toHaveBeenLastCalledWith('PRAGMA foreign_keys = ON;');

      consoleErrorSpy.mockRestore();
    });

    it('exporta todas as tabelas no formato v5', () => {
      mockedDb.getAllSync.mockReturnValue([]);

      const exported = localDbService.exportDatabaseJSON();
      expect(exported.version).toBe(5);
      expect(Array.isArray(exported.exercises)).toBe(true);
      expect(Array.isArray(exported.body_weight_logs)).toBe(true);
    });
  });

  describe('updateExercise e proteção contra sync do catálogo', () => {
    it('marca user_modified = 1 ao editar exercício', () => {
      const ok = localDbService.updateExercise(7, 'Supino Custom', 'Peito', 'Halteres');
      expect(ok).toBe(true);
      expect(mockedDb.runSync).toHaveBeenCalledWith(
        'UPDATE exercises SET name = ?, category = ?, equipment = ?, user_modified = 1 WHERE id = ?;',
        ['Supino Custom', 'Peito', 'Halteres', 7]
      );
    });
  });

  describe('saveWorkoutSession e rascunho ativo', () => {
    it('recusa salvar sessão vazia', () => {
      expect(() =>
        localDbService.saveWorkoutSession(
          1,
          'Push',
          '2026-12-10T10:00:00.000Z',
          '2026-12-10T10:40:00.000Z',
          []
        )
      ).toThrow();
    });

    it('grava sessão, normaliza set_type e limpa active_workout_draft na mesma transação', () => {
      mockedDb.runSync.mockReturnValueOnce({ lastInsertRowId: 42, changes: 1 });

      localDbService.saveWorkoutSession(
        1,
        'Push',
        '2026-12-10T10:00:00.000Z',
        '2026-12-10T10:40:00.000Z',
        [
          {
            exercise_id: 5,
            exercise_name: 'Supino',
            set_number: 1,
            reps_completed: 10,
            weight_kg: 80,
            set_type: 'invalid' as any,
          },
        ]
      );

      expect(mockedDb.withTransactionSync).toHaveBeenCalledTimes(1);
      expect(mockedDb.runSync).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO exercise_logs'),
        [42, 5, 'Supino', 1, 10, 80, 'normal']
      );
      expect(mockedDb.runSync).toHaveBeenCalledWith(
        'DELETE FROM active_workout_draft WHERE id = 1;'
      );
    });
  });
});