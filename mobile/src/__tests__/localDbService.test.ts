import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import {
  openMemoryDatabaseSync,
  resetAllMemoryDatabases,
} from './helpers/sqliteMemoryAdapter';
import { db, initDatabase } from '../database/db';
import { DEFAULT_EXERCISES } from '../data/defaultExercises';
import {
  localDbService,
  validateBackupPayload,
  MAX_SUPPORTED_BACKUP_VERSION,
  SetType,
} from '../services/localDbService';
import { settingsService } from '../services/settingsService';
import {
  BackupFileWriter,
  createPreRestoreSafetyBackup,
} from '../services/backupStorageService';
import { EncodingType } from 'expo-file-system/legacy';

jest.mock('expo-sqlite', () => ({
  openDatabaseSync: (name: string) => openMemoryDatabaseSync(name),
}));

describe('localDbService (SQLite real em memória)', () => {
  beforeEach(() => {
    resetAllMemoryDatabases();
    settingsService.invalidateCache();
    initDatabase();
  });

  describe('Catálogo de exercícios padrão e proteção contra sobrescrita (Item 1.3)', () => {
    it('preserva nome, categoria e equipamento editados pelo usuário após reabrir o app e não duplica o exercício', () => {
      const initialExercises = localDbService.getExercises();
      const initialCount = initialExercises.length;
      const target = initialExercises[0];

      const updated = localDbService.updateExercise(
        target.id,
        'Supino Reto Personalizado',
        'Ombros',
        'Máquina'
      );
      expect(updated).toBe(true);

      // Simula reabertura do app + novo sync de catálogo
      db.runSync("UPDATE app_meta SET value = '0' WHERE key = 'catalog_version';");
      initDatabase();

      const afterExercises = localDbService.getExercises();
      expect(afterExercises.length).toBe(initialCount);

      const reloaded = localDbService.getExerciseById(target.id);
      expect(reloaded?.name).toBe('Supino Reto Personalizado');
      expect(reloaded?.category).toBe('Ombros');
      expect(reloaded?.equipment).toBe('Máquina');
      expect(reloaded?.user_modified).toBe(1);
    });

    it('ao subir a versão do catálogo insere apenas exercícios novos sem tocar nos modificados pelo usuário', () => {
      const all = localDbService.getExercises();
      const modifiedEx = all[0];
      const untouchedEx = all[1];

      localDbService.updateExercise(
        modifiedEx.id,
        'Meu Exercício Editado',
        modifiedEx.category,
        modifiedEx.equipment
      );

      // Remove 1 exercício não modificado para simular entrada nova na próxima versão do catálogo
      db.runSync('DELETE FROM exercises WHERE id = ?;', [untouchedEx.id]);
      db.runSync("UPDATE app_meta SET value = '0' WHERE key = 'catalog_version';");

      initDatabase();

      const afterAll = localDbService.getExercises();
      expect(afterAll.length).toBe(DEFAULT_EXERCISES.length);
      expect(localDbService.getExerciseById(modifiedEx.id)?.name).toBe(
        'Meu Exercício Editado'
      );
      expect(afterAll.some((e) => e.name === untouchedEx.name)).toBe(true);
    });
  });

  describe('Backup e Restauração (Item 1.2 + Rollback real)', () => {
    it('executa round-trip completo de exportação e importação preservando rotinas, sessões, séries e peso corporal', () => {
      const bench = localDbService.getExercises()[0];
      const routineId = localDbService.createRoutine('Push Day', 'Peito e Tríceps');
      localDbService.addExerciseToRoutine(routineId, bench.id, 3, '10', 60);
      localDbService.saveWorkoutSession(
        routineId,
        'Push Day',
        '2026-12-10T10:00:00.000Z',
        '2026-12-10T10:45:00.000Z',
        [
          {
            exercise_id: bench.id,
            exercise_name: bench.name,
            set_number: 1,
            reps_completed: 10,
            weight_kg: 85,
            set_type: 'normal',
          },
        ]
      );
      localDbService.addBodyWeightLog(78.2, '2026-12-10T08:00:00.000Z', 'Manhã');

      const exported = localDbService.exportDatabaseJSON();
      expect(exported.version).toBe(MAX_SUPPORTED_BACKUP_VERSION);

      // Limpa o banco atual
      localDbService.resetDatabaseData();
      expect(localDbService.getRoutines()).toHaveLength(0);
      expect(localDbService.getWorkoutSessions()).toHaveLength(0);
      expect(localDbService.getBodyWeightLogs()).toHaveLength(0);

      // Restaura o backup exportado
      const importResult = localDbService.importDatabaseJSON(exported);
      expect(importResult).toEqual({ success: true });

      expect(localDbService.getRoutines()).toHaveLength(1);
      expect(localDbService.getWorkoutSessions()).toHaveLength(1);
      expect(localDbService.getWorkoutSessions()[0].logs[0].weight_kg).toBe(85);
      expect(localDbService.getBodyWeightLogs()).toHaveLength(1);
    });

    it('aceita backups das versões 1 a 4 e rejeita versão maior que a suportada', () => {
      const baseV1 = {
        version: 1,
        exportedAt: '2026-12-10T10:00:00.000Z',
        exercises: [{ id: 1, name: 'Supino Reto', category: 'Peito' }],
        routines: [],
        routine_exercises: [],
        workout_sessions: [],
        exercise_logs: [],
      };

      for (const v of [1, 2, 3, 4]) {
        const res = localDbService.importDatabaseJSON({ ...baseV1, version: v });
        expect(res.success).toBe(true);
      }

      const futureRes = localDbService.importDatabaseJSON({
        ...baseV1,
        version: MAX_SUPPORTED_BACKUP_VERSION + 1,
      });
      expect(futureRes).toEqual({
        success: false,
        error: 'Este backup foi criado por uma versão mais nova do app',
      });
    });

    it('rejeita registros órfãos e valores fora de faixa antes de alterar o banco', () => {
      const initialCount = localDbService.getExercises().length;

      const orphanBackup = {
        version: 4,
        exportedAt: '2026-12-10T10:00:00.000Z',
        exercises: [{ id: 1, name: 'Supino', category: 'Peito' }],
        routines: [{ id: 10, name: 'Push' }],
        routine_exercises: [{ id: 1, routine_id: 10, exercise_id: 9999 }],
        workout_sessions: [],
        exercise_logs: [],
      };

      expect(localDbService.importDatabaseJSON(orphanBackup).success).toBe(false);
      expect(localDbService.getExercises().length).toBe(initialCount);

      expect(
        validateBackupPayload({
          version: 4,
          exportedAt: '2026-12-10T10:00:00.000Z',
          exercises: [{ id: 1, name: 'Supino', category: 'Peito' }],
          routines: [],
          routine_exercises: [],
          workout_sessions: [
            {
              id: 1,
              routine_id: null,
              start_time: '2026-12-10T10:00:00.000Z',
              end_time: '2026-12-10T10:30:00.000Z',
            },
          ],
          exercise_logs: [
            {
              id: 1,
              session_id: 1,
              exercise_id: 1,
              set_number: 1,
              reps_completed: 10,
              weight_kg: -10,
            },
          ],
        }).valid
      ).toBe(false);
    });

    it('executa rollback real e preserva o banco intacto se ocorrer falha no meio da importação', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      const existingEx = localDbService.getExercises()[0];
      const existingRoutineId = localDbService.createRoutine('Rotina Original', 'Intacta');
      localDbService.addExerciseToRoutine(existingRoutineId, existingEx.id, 3, '12', 60);

      // Força falha SQL durante a inserção de exercise_logs dentro da transação de importação
      db.execSync(`
        CREATE TRIGGER fail_on_log_insert
        BEFORE INSERT ON exercise_logs
        BEGIN
          SELECT RAISE(ABORT, 'Erro simulado no meio da importação');
        END;
      `);

      const backupToImport = {
        version: 5,
        exportedAt: '2026-12-10T10:00:00.000Z',
        exercises: [{ id: 1, name: 'Novo Exercício', category: 'Peito' }],
        routines: [{ id: 20, name: 'Rotina do Backup', description: '' }],
        routine_exercises: [],
        workout_sessions: [
          {
            id: 30,
            routine_id: 20,
            routine_name: 'Rotina do Backup',
            start_time: '2026-12-10T10:00:00.000Z',
            end_time: '2026-12-10T10:40:00.000Z',
          },
        ],
        exercise_logs: [
          {
            id: 40,
            session_id: 30,
            exercise_id: 1,
            exercise_name: 'Novo Exercício',
            set_number: 1,
            reps_completed: 10,
            weight_kg: 60,
          },
        ],
      };

      const result = localDbService.importDatabaseJSON(backupToImport);
      expect(result.success).toBe(false);

      // Banco deve permanecer exatamente como estava antes da tentativa de importação
      const routinesAfter = localDbService.getRoutines();
      expect(routinesAfter).toHaveLength(1);
      expect(routinesAfter[0].name).toBe('Rotina Original');
      expect(localDbService.getWorkoutSessions()).toHaveLength(0);

      consoleErrorSpy.mockRestore();
    });

    it('grava o arquivo de backup de segurança pré-restauração e propaga erro caso a escrita falhe', async () => {
      const mockWrite = jest.fn<BackupFileWriter['writeAsStringAsync']>(async () => undefined);
      const mockFs: BackupFileWriter = {
        documentDirectory: 'file:///mock-docs/',
        EncodingType: {
          UTF8: 'utf8' as BackupFileWriter['EncodingType']['UTF8'],
          Base64: EncodingType.Base64,
        },
        writeAsStringAsync: mockWrite,
      };

      const savedUri = await createPreRestoreSafetyBackup(mockFs);
      expect(savedUri).toContain('file:///mock-docs/gymtracker_pre_restore_');
      expect(savedUri.endsWith('.json')).toBe(true);
      expect(mockWrite).toHaveBeenCalledTimes(1);

      mockWrite.mockRejectedValueOnce(new Error('Disk full'));
      await expect(createPreRestoreSafetyBackup(mockFs)).rejects.toThrow('Disk full');

      await expect(
        createPreRestoreSafetyBackup({ ...mockFs, documentDirectory: null })
      ).rejects.toThrow('Diretório de documentos indisponível no dispositivo.');
    });
  });

  describe('Rascunho ativo e atomicidade de saveWorkoutSession', () => {
    it('salva, lê e limpa o rascunho ativo', () => {
      expect(localDbService.getActiveWorkoutDraft()).toBeNull();

      localDbService.saveActiveWorkoutDraft({
        routineId: 3,
        routineName: 'Pull Day',
        startedAtMs: 1700000000000,
        draftJson: '{"sets":[]}',
      });

      const draft = localDbService.getActiveWorkoutDraft();
      expect(draft).not.toBeNull();
      expect(draft?.routineName).toBe('Pull Day');
      expect(draft?.draftJson).toBe('{"sets":[]}');

      localDbService.clearActiveWorkoutDraft();
      expect(localDbService.getActiveWorkoutDraft()).toBeNull();
    });

    it('salva sessão, normaliza set_type inválido e limpa o rascunho na mesma transação', () => {
      const bench = localDbService.getExercises()[0];
      const routineId = localDbService.createRoutine('Push', '');

      localDbService.saveActiveWorkoutDraft({
        routineId,
        routineName: 'Push',
        startedAtMs: Date.now() - 60000,
        draftJson: '{"inProgress":true}',
      });

      localDbService.saveWorkoutSession(
        routineId,
        'Push',
        '2026-12-10T10:00:00.000Z',
        '2026-12-10T10:40:00.000Z',
        [
          {
            exercise_id: bench.id,
            exercise_name: bench.name,
            set_number: 1,
            reps_completed: 10,
            weight_kg: 80,
            set_type: 'invalid' as unknown as SetType,
          },
        ]
      );

      expect(localDbService.getActiveWorkoutDraft()).toBeNull();
      const sessions = localDbService.getWorkoutSessions();
      expect(sessions).toHaveLength(1);
      expect(sessions[0].logs[0].set_type).toBe('normal');
    });

    it('faz rollback total se ocorrer falha ao inserir a 3ª série (não grava sessão nem séries anteriores)', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      const bench = localDbService.getExercises()[0];
      const routineId = localDbService.createRoutine('Push', '');

      localDbService.saveActiveWorkoutDraft({
        routineId,
        routineName: 'Push',
        startedAtMs: Date.now() - 60000,
        draftJson: '{"sets":3}',
      });

      // Trigger que aborta exatamente na 3ª série
      db.execSync(`
        CREATE TRIGGER abort_third_set
        BEFORE INSERT ON exercise_logs
        WHEN NEW.set_number = 3
        BEGIN
          SELECT RAISE(ABORT, 'Falha na 3a série');
        END;
      `);

      expect(() =>
        localDbService.saveWorkoutSession(
          routineId,
          'Push',
          '2026-12-10T10:00:00.000Z',
          '2026-12-10T10:40:00.000Z',
          [
            {
              exercise_id: bench.id,
              exercise_name: bench.name,
              set_number: 1,
              reps_completed: 10,
              weight_kg: 80,
            },
            {
              exercise_id: bench.id,
              exercise_name: bench.name,
              set_number: 2,
              reps_completed: 9,
              weight_kg: 80,
            },
            {
              exercise_id: bench.id,
              exercise_name: bench.name,
              set_number: 3,
              reps_completed: 8,
              weight_kg: 80,
            },
          ]
        )
      ).toThrow();

      // Nenhuma sessão nem série parcial foi gravada, e o rascunho segue salvo
      expect(localDbService.getWorkoutSessions()).toHaveLength(0);
      const orphanLogs = db.getFirstSync<{ count: number }>(
        'SELECT COUNT(*) as count FROM exercise_logs;'
      );
      expect(orphanLogs?.count).toBe(0);
      expect(localDbService.getActiveWorkoutDraft()).not.toBeNull();

      consoleErrorSpy.mockRestore();
    });
  });
});
