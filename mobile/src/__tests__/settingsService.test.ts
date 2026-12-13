import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { db } from '../database/db';
import { settingsService, DEFAULT_SETTINGS } from '../services/settingsService';

jest.mock('../database/db', () => ({
  db: {
    execSync: jest.fn(),
    runSync: jest.fn(),
    getFirstSync: jest.fn(),
  },
}));

const mockedDb = db as unknown as {
  execSync: jest.Mock;
  runSync: jest.Mock;
  getFirstSync: jest.Mock;
};

describe('settingsService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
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

  describe('calculateEstimated1RM', () => {
    it('retorna 0 para carga inválida e o próprio peso para 1 repetição', () => {
      expect(settingsService.calculateEstimated1RM(0, 10, 'epley')).toBe(0);
      expect(settingsService.calculateEstimated1RM(-20, 5, 'epley')).toBe(0);
      expect(settingsService.calculateEstimated1RM(100, 1, 'epley')).toBe(100);
      expect(settingsService.calculateEstimated1RM(100, 0, 'brzycki')).toBe(100);
    });

    it('calcula 1RM pelas fórmulas Epley, Brzycki e Lander', () => {
      expect(settingsService.calculateEstimated1RM(100, 10, 'epley')).toBe(133.3);
      expect(settingsService.calculateEstimated1RM(100, 10, 'brzycki')).toBe(133.3);
      expect(settingsService.calculateEstimated1RM(100, 10, 'lander')).toBe(134.1);
    });

    it('limita repetições extremas para evitar divisão por zero em Brzycki e Lander', () => {
      expect(settingsService.calculateEstimated1RM(100, 40, 'brzycki')).toBe(3600);
      expect(Number.isFinite(settingsService.calculateEstimated1RM(100, 40, 'lander'))).toBe(true);
    });

    it('retorna os rótulos legíveis das fórmulas', () => {
      expect(settingsService.getOneRmFormulaLabel('epley')).toBe('Epley');
      expect(settingsService.getOneRmFormulaLabel('brzycki')).toBe('Brzycki');
      expect(settingsService.getOneRmFormulaLabel('lander')).toBe('Lander');
    });
  });

  describe('persistência e cache no SQLite', () => {
    it('lê configurações do banco, converte tipos booleanos/enums e reutiliza cache', () => {
      mockedDb.getFirstSync.mockReturnValueOnce({
        athlete_name: 'Lucas',
        weekly_goal: 5,
        default_rest_seconds: 90,
        auto_start_rest_timer: 0,
        sound_alert_enabled: 1,
        vibration_alert_enabled: 0,
        weight_unit: 'lb',
        one_rm_formula: 'brzycki',
        language: 'pt-BR',
      });

      const firstRead = settingsService.getSettings();
      expect(firstRead).toEqual({
        athleteName: 'Lucas',
        weeklyGoal: 5,
        defaultRestSeconds: 90,
        autoStartRestTimer: false,
        soundAlertEnabled: true,
        vibrationAlertEnabled: false,
        weightUnit: 'lb',
        oneRmFormula: 'brzycki',
        language: 'pt-BR',
      });

      // Segunda leitura deve vir da memória sem consultar o SQLite novamente
      const secondRead = settingsService.getSettings();
      expect(secondRead).toEqual(firstRead);
      expect(mockedDb.getFirstSync).toHaveBeenCalledTimes(1);
    });

    it('atualiza uma configuração isolada e persiste via UPDATE', () => {
      mockedDb.getFirstSync.mockReturnValueOnce(null);

      const updated = settingsService.updateSetting('weightUnit', 'lb');
      expect(updated.weightUnit).toBe('lb');
      expect(updated.athleteName).toBe(DEFAULT_SETTINGS.athleteName);
      expect(mockedDb.runSync).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE user_settings SET'),
        expect.arrayContaining(['lb'])
      );
    });

    it('restaura valores padrão ao chamar resetSettings', () => {
      mockedDb.getFirstSync.mockReturnValueOnce(null);
      settingsService.updateSettings({ athleteName: 'Teste', weeklyGoal: 6, weightUnit: 'lb' });

      const reset = settingsService.resetSettings();
      expect(reset).toEqual(DEFAULT_SETTINGS);
    });
  });
});