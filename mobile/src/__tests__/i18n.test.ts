import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { resetAllMemoryDatabases } from './helpers/sqliteMemoryAdapter';
import { initDatabase } from '../database/db';
import { settingsService } from '../services/settingsService';
import { getTranslations, normalizeLanguage } from '../i18n/translations';

describe('Internacionalização (pt-BR / en) e Preferência de Idioma', () => {
  beforeEach(() => {
    resetAllMemoryDatabases();
    settingsService.invalidateCache();
    initDatabase();
  });

  it('normaliza códigos de idioma corretamente para pt-BR ou en', () => {
    expect(normalizeLanguage('pt-BR')).toBe('pt-BR');
    expect(normalizeLanguage('pt')).toBe('pt-BR');
    expect(normalizeLanguage('en')).toBe('en');
    expect(normalizeLanguage('en-US')).toBe('en');
    expect(normalizeLanguage(undefined)).toBe('pt-BR');
    expect(normalizeLanguage(null)).toBe('pt-BR');
  });

  it('retorna dicionários completos para pt-BR e en', () => {
    const pt = getTranslations('pt-BR');
    const en = getTranslations('en');

    expect(pt.tabs.home).toBe('Início');
    expect(en.tabs.home).toBe('Home');
    expect(pt.home.weekDays).toHaveLength(7);
    expect(en.home.weekDays).toHaveLength(7);
    expect(pt.workout.restLabel).toBe('DESCANSO');
    expect(en.workout.restLabel).toBe('REST');
  });

  it('persiste alteração de idioma no SQLite e notifica ouvintes inscritos', () => {
    const listener = jest.fn();
    const unsubscribe = settingsService.subscribe(listener);

    expect(settingsService.getSettings().language).toBe('pt-BR');

    settingsService.updateSetting('language', 'en');
    expect(listener).toHaveBeenCalledTimes(1);

    settingsService.invalidateCache();
    expect(settingsService.getSettings().language).toBe('en');

    unsubscribe();
  });
});
