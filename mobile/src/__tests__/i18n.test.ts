import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { resetAllMemoryDatabases } from './helpers/sqliteMemoryAdapter';
import { initDatabase } from '../database/db';
import { settingsService } from '../services/settingsService';
import { EQUIPMENT_TYPES, EXERCISE_CATEGORIES } from '../data/defaultExercises';
import {
  getTranslations,
  normalizeLanguage,
  translateCategory,
  translateEquipment,
  TRANSLATIONS,
} from '../i18n/translations';

function collectShape(obj: unknown, prefix = ''): [string, string][] {
  const entries: [string, string][] = [];
  if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) {
    const type = Array.isArray(obj) ? `array(${obj.length})` : typeof obj;
    entries.push([prefix, type]);
    return entries;
  }
  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    const nextKey = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      entries.push(...collectShape(value, nextKey));
    } else if (Array.isArray(value)) {
      entries.push([nextKey, `array(${value.length})`]);
    } else {
      entries.push([nextKey, typeof value]);
    }
  }
  return entries.sort(([a], [b]) => a.localeCompare(b));
}

function collectEmptyStrings(obj: unknown, prefix = ''): string[] {
  if (typeof obj === 'string') {
    return obj.trim().length === 0 ? [prefix] : [];
  }
  if (Array.isArray(obj)) {
    return obj.flatMap((item, idx) => collectEmptyStrings(item, `${prefix}[${idx}]`));
  }
  if (obj !== null && typeof obj === 'object') {
    return Object.entries(obj as Record<string, unknown>).flatMap(([key, value]) =>
      collectEmptyStrings(value, prefix ? `${prefix}.${key}` : key)
    );
  }
  return [];
}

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

  it('mantém paridade total de chaves, tipos e tamanhos entre pt-BR e en sem strings vazias', () => {
    expect(collectShape(TRANSLATIONS['pt-BR'])).toEqual(collectShape(TRANSLATIONS.en));
    expect(collectEmptyStrings(TRANSLATIONS['pt-BR'])).toEqual([]);
    expect(collectEmptyStrings(TRANSLATIONS.en)).toEqual([]);
  });

  it('cobre todas as categorias e equipamentos padrão em pt-BR e en', () => {
    const pt = getTranslations('pt-BR');
    const en = getTranslations('en');

    for (const category of EXERCISE_CATEGORIES) {
      expect(pt.categories[category]).toBe(category);
      expect(en.categories[category]).toBeTruthy();
      expect(translateCategory(category, 'pt-BR')).toBe(category);
      expect(translateCategory(category, 'en')).toBe(en.categories[category]);
    }

    for (const equipment of EQUIPMENT_TYPES) {
      expect(pt.equipments[equipment]).toBe(equipment);
      expect(en.equipments[equipment]).toBeTruthy();
      expect(translateEquipment(equipment, 'pt-BR')).toBe(equipment);
      expect(translateEquipment(equipment, 'en')).toBe(en.equipments[equipment]);
    }
  });

  it('preserva o valor original para categorias/equipamentos customizados ou chaves de protótipo', () => {
    expect(translateCategory('Pernas', 'en')).toBe('Legs');
    expect(translateCategory('Outro', 'en')).toBe('Other');
    expect(translateCategory('Geral', 'en')).toBe('General');
    expect(translateCategory('Categoria Customizada', 'en')).toBe('Categoria Customizada');
    expect(translateEquipment('Elástico', 'en')).toBe('Elástico');
    expect(translateCategory('toString', 'en')).toBe('toString');
    expect(translateEquipment('constructor', 'en')).toBe('constructor');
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
