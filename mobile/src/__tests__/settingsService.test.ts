import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import {
  openMemoryDatabaseSync,
  resetAllMemoryDatabases,
} from './helpers/sqliteMemoryAdapter';
import { db } from '../database/db';
import { settingsService, DEFAULT_SETTINGS } from '../services/settingsService';

jest.mock('expo-sqlite', () => ({
  openDatabaseSync: (name: string) => openMemoryDatabaseSync(name),
}));

describe('settingsService (SQLite real + regras de 1RM e unidades)', () => {
  beforeEach(() => {
    resetAllMemoryDatabases();
    settingsService.invalidateCache();
  });

  describe('conversão e formatação de unidades (kg / lb)', () => {
    it('mantém valores em kg arredondados para 1 casa decimal', () => {
      expect(settingsService.toDisplayWeight(82.54, 'kg')).toBe(82.5);
      expect(settingsService.fromDisplayWeight(82.5, 'kg')).toBe(82.5);
      expect(settingsService.formatWeight(60, 'kg')).toBe('60 kg');
    });

    it('converte corretamente entre kg e lb', () => {
      expect(settingsService.toDisplayWeight(100, 'lb')).toBe(220.5);
      expect(settingsService.fromDisplayWeight(220.462, 'lb')).toBe(100);
      expect(settingsService.formatWeight(60, 'lb')).toBe('132.3 lb');
    });

    it('retorna 0 para valores nulos, zero ou inválidos', () => {
      expect(settingsService.toDisplayWeight(0, 'lb')).toBe(0);
      expect(settingsService.toDisplayWeight(Number.NaN, 'kg')).toBe(0);
      expect(settingsService.fromDisplayWeight(0, 'lb')).toBe(0);
      expect(settingsService.fromDisplayWeight(Number.NaN, 'lb')).toBe(0);
    });
  });

  describe('calculateEstimated1RM e casos de borda', () => {
    it('retorna 0 para carga zero, negativa ou NaN em qualquer fórmula', () => {
      for (const formula of ['epley', 'brzycki', 'lander'] as const) {
        expect(settingsService.calculateEstimated1RM(0, 10, formula)).toBe(0);
        expect(settingsService.calculateEstimated1RM(-25, 8, formula)).toBe(0);
        expect(settingsService.calculateEstimated1RM(Number.NaN, 8, formula)).toBe(0);
      }
    });

    it('retorna a própria carga quando reps <= 1 (incluindo reps = 0 e negativas)', () => {
      for (const formula of ['epley', 'brzycki', 'lander'] as const) {
        expect(settingsService.calculateEstimated1RM(100, 0, formula)).toBe(100);
        expect(settingsService.calculateEstimated1RM(100, 1, formula)).toBe(100);
        expect(settingsService.calculateEstimated1RM(100, -4, formula)).toBe(100);
      }
    });

    it('calcula 1RM pelas fórmulas Epley, Brzycki e Lander', () => {
      expect(settingsService.calculateEstimated1RM(100, 10, 'epley')).toBe(133.3);
      expect(settingsService.calculateEstimated1RM(100, 10, 'brzycki')).toBe(133.3);
      expect(settingsService.calculateEstimated1RM(100, 10, 'lander')).toBe(134.1);
    });

    it('protege Brzycki e Lander contra divisão por zero ou denominador negativo em repetições altas (>= 37)', () => {
      // Brzycki: reps = 37 seria (37 - 37) = 0; teto em 36 -> 100 * 36 / 1 = 3600
      expect(settingsService.calculateEstimated1RM(100, 36, 'brzycki')).toBe(3600);
      expect(settingsService.calculateEstimated1RM(100, 37, 'brzycki')).toBe(3600);
      expect(settingsService.calculateEstimated1RM(100, 60, 'brzycki')).toBe(3600);

      // Lander: reps >= 38 faria (101.3 - 2.67123 * reps) <= 0; teto em 37 mantém resultado finito e positivo
      const lander37 = settingsService.calculateEstimated1RM(100, 37, 'lander');
      const lander38 = settingsService.calculateEstimated1RM(100, 38, 'lander');
      const lander60 = settingsService.calculateEstimated1RM(100, 60, 'lander');

      expect(Number.isFinite(lander37)).toBe(true);
      expect(lander37).toBeGreaterThan(0);
      expect(lander38).toBe(lander37);
      expect(lander60).toBe(lander37);
    });

    it('retorna os rótulos legíveis das fórmulas', () => {
      expect(settingsService.getOneRmFormulaLabel('epley')).toBe('Epley');
      expect(settingsService.getOneRmFormulaLabel('brzycki')).toBe('Brzycki');
      expect(settingsService.getOneRmFormulaLabel('lander')).toBe('Lander');
    });
  });

  describe('persistência real no SQLite', () => {
    it('cria configurações padrão no primeiro acesso e persiste atualizações', () => {
      const initial = settingsService.getSettings();
      expect(initial).toEqual(DEFAULT_SETTINGS);

      const updated = settingsService.updateSettings({
        athleteName: 'Lucas',
        weeklyGoal: 5,
        defaultRestSeconds: 90,
        autoStartRestTimer: false,
        weightUnit: 'lb',
        oneRmFormula: 'lander',
      });

      expect(updated.athleteName).toBe('Lucas');
      expect(updated.weightUnit).toBe('lb');

      // Invalida o cache em memória para confirmar que veio gravado no SQLite
      settingsService.invalidateCache();
      const reloaded = settingsService.getSettings();
      expect(reloaded).toEqual(updated);

      const rawRow = db.getFirstSync<{ weight_unit: string; one_rm_formula: string }>(
        'SELECT weight_unit, one_rm_formula FROM user_settings WHERE id = 1;'
      );
      expect(rawRow).toEqual({ weight_unit: 'lb', one_rm_formula: 'lander' });
    });

    it('restaura valores padrão no SQLite ao chamar resetSettings', () => {
      settingsService.updateSettings({
        athleteName: 'Teste',
        weeklyGoal: 6,
        weightUnit: 'lb',
      });
      const reset = settingsService.resetSettings();
      expect(reset).toEqual(DEFAULT_SETTINGS);

      settingsService.invalidateCache();
      expect(settingsService.getSettings()).toEqual(DEFAULT_SETTINGS);
    });
  });
});
