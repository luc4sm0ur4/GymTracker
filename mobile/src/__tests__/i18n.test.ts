import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { resetAllMemoryDatabases } from './helpers/sqliteMemoryAdapter';
import { initDatabase } from '../database/db';
import { ONE_RM_FORMULAS, settingsService } from '../services/settingsService';
import { validateBackupPayload } from '../services/localDbService';
import { EQUIPMENT_TYPES, EXERCISE_CATEGORIES } from '../data/defaultExercises';
import { BAR_PRESETS_BY_UNIT } from '../utils/plateCalculator';
import {
  getTranslations,
  normalizeLanguage,
  translateBackupError,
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

  it('traduz todos os rótulos de barra de BAR_PRESETS_BY_UNIT em en e preserva em pt-BR', () => {
    const pt = getTranslations('pt-BR');
    const en = getTranslations('en');

    const expectedEnByLabel: Record<string, string> = {
      '20 kg (Olímpica)': '20 kg (Olympic)',
      '15 kg (Técnica)': '15 kg (Technique)',
      '12 kg (Reta)': '12 kg (Straight)',
      '10 kg (Barra W)': '10 kg (EZ Bar)',
      '0 kg (Sem barra)': '0 kg (No bar)',
      '45 lb (Olímpica)': '45 lb (Olympic)',
      '35 lb (Técnica)': '35 lb (Technique)',
      '25 lb (Barra W)': '25 lb (EZ Bar)',
      '0 lb (Sem barra)': '0 lb (No bar)',
    };

    const allPresets = [...BAR_PRESETS_BY_UNIT.kg, ...BAR_PRESETS_BY_UNIT.lb];
    expect(allPresets).toHaveLength(Object.keys(expectedEnByLabel).length);

    for (const preset of allPresets) {
      expect(pt.plateCalculator.barPresetLabel(preset.label)).toBe(preset.label);
      const translated = en.plateCalculator.barPresetLabel(preset.label);
      expect(translated).toBe(expectedEnByLabel[preset.label]);
      expect(translated).not.toMatch(/Olímpica|Técnica|Reta|Barra W|Sem barra/);
    }
  });

  it('cobre todas as equações de ONE_RM_FORMULAS em pt-BR e en com separador decimal correto', () => {
    const pt = getTranslations('pt-BR');
    const en = getTranslations('en');

    for (const formula of ONE_RM_FORMULAS) {
      expect(pt.oneRmEquations[formula.id]).toBe(formula.equation);
      expect(en.oneRmEquations[formula.id]).toBeTruthy();
      expect(en.oneRmEquations[formula.id]).not.toMatch(/carga|repetições|\d,\d/);
    }

    expect(pt.oneRmEquations.lander).toContain('101,3');
    expect(en.oneRmEquations.epley).toBe('weight × (1 + reps ÷ 30)');
    expect(en.oneRmEquations.brzycki).toBe('weight × 36 ÷ (37 − reps)');
    expect(en.oneRmEquations.lander).toBe('(100 × weight) ÷ (101.3 − 2.67123 × reps)');
  });

  it('traduz mensagens fixas e dinâmicas de erro de backup em en e preserva fallback/pt-BR', () => {
    const fixedCases: [string, string][] = [
      [
        'O arquivo JSON não contém um objeto de backup válido.',
        'The JSON file does not contain a valid backup object.',
      ],
      [
        'A versão do arquivo de backup é inválida ou está ausente.',
        'The backup file version is invalid or missing.',
      ],
      [
        'Este backup foi criado por uma versão mais nova do app',
        'This backup was created by a newer version of the app.',
      ],
      ['A data de exportação do backup é inválida.', 'The backup export date is invalid.'],
      [
        'O backup precisa conter uma lista válida de exercícios.',
        'The backup must contain a valid list of exercises.',
      ],
      [
        'Existem exercícios com campos obrigatórios inválidos no arquivo.',
        'There are exercises with invalid required fields in the file.',
      ],
      [
        'A lista de rotinas do backup está corrompida.',
        'The backup routines list is corrupted.',
      ],
      [
        'Existem rotinas inválidas no arquivo de backup.',
        'There are invalid routines in the backup file.',
      ],
      [
        'A lista de exercícios das rotinas está corrompida.',
        'The routine exercises list is corrupted.',
      ],
      [
        'Existem vínculos de rotina inválidos no arquivo de backup.',
        'There are invalid routine links in the backup file.',
      ],
      [
        'O histórico de sessões do backup está corrompido.',
        'The backup session history is corrupted.',
      ],
      [
        'Existem sessões de treino inválidas no backup.',
        'There are invalid workout sessions in the backup.',
      ],
      [
        'Existem sessões de treino com ID ou data inválida no backup.',
        'There are workout sessions with an invalid ID or date in the backup.',
      ],
      [
        'Os registros de séries do backup estão corrompidos.',
        'The backup set records are corrupted.',
      ],
      [
        'Existem séries inválidas no arquivo de backup.',
        'There are invalid sets in the backup file.',
      ],
      [
        'Os registros de peso corporal estão corrompidos.',
        'The body weight records are corrupted.',
      ],
      [
        'Existem registros de peso corporal inválidos no backup.',
        'There are invalid body weight records in the backup.',
      ],
      [
        'Existem registros de peso corporal com data ou valor inválido no backup.',
        'There are body weight records with an invalid date or value in the backup.',
      ],
      [
        'Falha na integridade referencial dos dados importados (PRAGMA foreign_key_check).',
        'Referential integrity check failed for the imported data (PRAGMA foreign_key_check).',
      ],
      [
        'Falha ao gravar os dados do backup. Seus dados anteriores foram preservados.',
        'Failed to write backup data. Your previous data has been preserved.',
      ],
    ];

    const dynamicCases: [string, string][] = [
      [
        'Existem exercícios com ID duplicado (42) no arquivo de backup.',
        'There are exercises with duplicate ID (42) in the backup file.',
      ],
      [
        'Existem rotinas com ID duplicado (7) no arquivo de backup.',
        'There are routines with duplicate ID (7) in the backup file.',
      ],
      [
        'Existem vínculos de rotina com ID duplicado (11) no backup.',
        'There are routine links with duplicate ID (11) in the backup.',
      ],
      [
        'Vínculo de rotina (11) referencia uma rotina inexistente (99).',
        'Routine link (11) references a non-existent routine (99).',
      ],
      [
        'Vínculo de rotina (11) referencia um exercício inexistente (88).',
        'Routine link (11) references a non-existent exercise (88).',
      ],
      [
        'Existem sessões de treino com ID duplicado (5) no backup.',
        'There are workout sessions with duplicate ID (5) in the backup.',
      ],
      [
        'A sessão de treino (5) referencia uma rotina inexistente (99).',
        'Workout session (5) references a non-existent routine (99).',
      ],
      [
        'Existem séries com ID duplicado (3) no arquivo de backup.',
        'There are sets with duplicate ID (3) in the backup file.',
      ],
      [
        'A série (3) pertence a uma sessão inexistente (999).',
        'Set (3) belongs to a non-existent session (999).',
      ],
      ['Número de série inválido (0) no registro 3.', 'Invalid set number (0) in record 3.'],
      ['Repetições negativas (-2) no registro 3.', 'Negative reps (-2) in record 3.'],
      ['Carga negativa (-10) no registro 3.', 'Negative weight (-10) in record 3.'],
      [
        'Existem registros de peso corporal com ID duplicado (9) no backup.',
        'There are body weight records with duplicate ID (9) in the backup.',
      ],
      [
        'Peso corporal negativo (-75.5) no registro 9.',
        'Negative body weight (-75.5) in record 9.',
      ],
    ];

    for (const [ptMessage, enExpected] of [...fixedCases, ...dynamicCases]) {
      expect(translateBackupError(ptMessage, 'pt-BR')).toBe(ptMessage);
      expect(translateBackupError(ptMessage, 'en')).toBe(enExpected);
    }

    // Fallback seguro para mensagens desconhecidas e chaves de protótipo
    expect(translateBackupError('Erro desconhecido', 'en')).toBe('Erro desconhecido');
    expect(translateBackupError('toString', 'en')).toBe('toString');
    expect(translateBackupError('constructor', 'en')).toBe('constructor');

    // Integração com retornos reais de validateBackupPayload
    const futureVersionResult = validateBackupPayload({ version: 999 });
    expect(futureVersionResult.valid).toBe(false);
    expect(translateBackupError(futureVersionResult.error ?? '', 'en')).toBe(
      'This backup was created by a newer version of the app.'
    );

    const duplicateExerciseResult = validateBackupPayload({
      version: 4,
      exercises: [
        { id: 1, name: 'Supino', category: 'Peito' },
        { id: 1, name: 'Agachamento', category: 'Pernas' },
      ],
    });
    expect(duplicateExerciseResult.valid).toBe(false);
    expect(translateBackupError(duplicateExerciseResult.error ?? '', 'en')).toBe(
      'There are exercises with duplicate ID (1) in the backup file.'
    );
  });
});
