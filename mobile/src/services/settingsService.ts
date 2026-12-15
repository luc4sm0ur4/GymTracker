import { db } from '../database/db';
import { AppLanguage, normalizeLanguage } from '../i18n/translations';

export type WeightUnit = 'kg' | 'lb';
export type OneRmFormula = 'epley' | 'brzycki' | 'lander';
export type { AppLanguage };

export interface AppSettings {
  athleteName: string;
  weeklyGoal: number;
  defaultRestSeconds: number;
  autoStartRestTimer: boolean;
  soundAlertEnabled: boolean;
  vibrationAlertEnabled: boolean;
  weightUnit: WeightUnit;
  oneRmFormula: OneRmFormula;
  language: AppLanguage;
}

interface UserSettingsRow {
  id: number;
  athlete_name: string | null;
  weekly_goal: number | null;
  default_rest_seconds: number | null;
  auto_start_rest_timer: number | null;
  sound_alert_enabled: number | null;
  vibration_alert_enabled: number | null;
  weight_unit: string | null;
  one_rm_formula: string | null;
  language: string | null;
}

export const DEFAULT_SETTINGS: AppSettings = {
  athleteName: 'Atleta',
  weeklyGoal: 4,
  defaultRestSeconds: 60,
  autoStartRestTimer: true,
  soundAlertEnabled: true,
  vibrationAlertEnabled: true,
  weightUnit: 'kg',
  oneRmFormula: 'epley',
  language: 'pt-BR',
};

export const ONE_RM_FORMULAS: {
  id: OneRmFormula;
  name: string;
  equation: string;
  description: string;
}[] = [
  {
    id: 'epley',
    name: 'Epley',
    equation: 'carga × (1 + reps ÷ 30)',
    description: 'Padrão geral, equilibrada para faixas médias de repetições.',
  },
  {
    id: 'brzycki',
    name: 'Brzycki',
    equation: 'carga × 36 ÷ (37 − repetições)',
    description: 'Muito usada em faixas baixas/moderadas de repetições.',
  },
  {
    id: 'lander',
    name: 'Lander',
    equation: '(100 × carga) ÷ (101,3 − 2,67123 × repetições)',
    description: 'Alta precisão para cargas submáximas e controle de força.',
  },
];

const KG_TO_LB = 2.20462;

type SettingsListener = (settings: AppSettings) => void;

class SettingsService {
  private cachedSettings: AppSettings | null = null;
  private initialized = false;
  private listeners = new Set<SettingsListener>();

  subscribe(listener: SettingsListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(settings: AppSettings) {
    for (const listener of this.listeners) {
      try {
        listener({ ...settings });
      } catch {
        // ignora erro em ouvinte isolado
      }
    }
  }

  private ensureTable() {
    if (this.initialized) return;

    try {
      db.execSync(`
        CREATE TABLE IF NOT EXISTS user_settings (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          athlete_name TEXT NOT NULL DEFAULT 'Atleta',
          weekly_goal INTEGER NOT NULL DEFAULT 4,
          default_rest_seconds INTEGER NOT NULL DEFAULT 60,
          auto_start_rest_timer INTEGER NOT NULL DEFAULT 1,
          sound_alert_enabled INTEGER NOT NULL DEFAULT 1,
          vibration_alert_enabled INTEGER NOT NULL DEFAULT 1,
          weight_unit TEXT NOT NULL DEFAULT 'kg',
          one_rm_formula TEXT NOT NULL DEFAULT 'epley',
          language TEXT NOT NULL DEFAULT 'pt-BR'
        );
      `);

      db.runSync(
        `INSERT OR IGNORE INTO user_settings (
          id, athlete_name, weekly_goal, default_rest_seconds,
          auto_start_rest_timer, sound_alert_enabled, vibration_alert_enabled,
          weight_unit, one_rm_formula, language
        ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          DEFAULT_SETTINGS.athleteName,
          DEFAULT_SETTINGS.weeklyGoal,
          DEFAULT_SETTINGS.defaultRestSeconds,
          DEFAULT_SETTINGS.autoStartRestTimer ? 1 : 0,
          DEFAULT_SETTINGS.soundAlertEnabled ? 1 : 0,
          DEFAULT_SETTINGS.vibrationAlertEnabled ? 1 : 0,
          DEFAULT_SETTINGS.weightUnit,
          DEFAULT_SETTINGS.oneRmFormula,
          DEFAULT_SETTINGS.language,
        ]
      );

      this.initialized = true;
    } catch (error) {
      console.error('Erro ao inicializar tabela user_settings:', error);
    }
  }

  invalidateCache() {
    this.cachedSettings = null;
    this.initialized = false;
  }

  getSettings(): AppSettings {
    if (this.cachedSettings) {
      return { ...this.cachedSettings };
    }

    this.ensureTable();

    try {
      const row = db.getFirstSync<UserSettingsRow>(
        'SELECT * FROM user_settings WHERE id = 1;'
      );
      if (row) {
        const unit: WeightUnit = row.weight_unit === 'lb' ? 'lb' : 'kg';
        const formula: OneRmFormula =
          row.one_rm_formula === 'brzycki' || row.one_rm_formula === 'lander'
            ? row.one_rm_formula
            : 'epley';

        this.cachedSettings = {
          athleteName: String(row.athlete_name || DEFAULT_SETTINGS.athleteName),
          weeklyGoal: Number(row.weekly_goal) || DEFAULT_SETTINGS.weeklyGoal,
          defaultRestSeconds:
            Number(row.default_rest_seconds) || DEFAULT_SETTINGS.defaultRestSeconds,
          autoStartRestTimer: Boolean(row.auto_start_rest_timer),
          soundAlertEnabled: Boolean(row.sound_alert_enabled),
          vibrationAlertEnabled: Boolean(row.vibration_alert_enabled),
          weightUnit: unit,
          oneRmFormula: formula,
          language: normalizeLanguage(row.language),
        };
        return { ...this.cachedSettings };
      }
    } catch (error) {
      console.error('Erro ao ler configurações:', error);
    }

    return { ...DEFAULT_SETTINGS };
  }

  updateSetting<K extends keyof AppSettings>(key: K, value: AppSettings[K]): AppSettings {
    return this.updateSettings({ [key]: value } as Partial<AppSettings>);
  }

  updateSettings(partial: Partial<AppSettings>): AppSettings {
    const current = this.getSettings();
    const updated: AppSettings = {
      ...current,
      ...partial,
      language: normalizeLanguage(partial.language ?? current.language),
    };

    try {
      this.ensureTable();
      db.runSync(
        `UPDATE user_settings SET
          athlete_name = ?,
          weekly_goal = ?,
          default_rest_seconds = ?,
          auto_start_rest_timer = ?,
          sound_alert_enabled = ?,
          vibration_alert_enabled = ?,
          weight_unit = ?,
          one_rm_formula = ?,
          language = ?
        WHERE id = 1;`,
        [
          updated.athleteName,
          updated.weeklyGoal,
          updated.defaultRestSeconds,
          updated.autoStartRestTimer ? 1 : 0,
          updated.soundAlertEnabled ? 1 : 0,
          updated.vibrationAlertEnabled ? 1 : 0,
          updated.weightUnit,
          updated.oneRmFormula,
          updated.language,
        ]
      );
      this.cachedSettings = updated;
      this.notifyListeners(updated);
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
    }

    return { ...updated };
  }

  resetSettings(): AppSettings {
    return this.updateSettings({ ...DEFAULT_SETTINGS });
  }

  toDisplayWeight(weightKg: number, unit?: WeightUnit): number {
    const activeUnit = unit ?? this.getSettings().weightUnit;
    if (!Number.isFinite(weightKg) || weightKg === 0) return 0;
    if (activeUnit === 'lb') {
      return Math.round(weightKg * KG_TO_LB * 10) / 10;
    }
    return Math.round(weightKg * 10) / 10;
  }

  fromDisplayWeight(displayWeight: number, unit?: WeightUnit): number {
    const activeUnit = unit ?? this.getSettings().weightUnit;
    if (!Number.isFinite(displayWeight) || displayWeight === 0) return 0;
    if (activeUnit === 'lb') {
      return Math.round((displayWeight / KG_TO_LB) * 100) / 100;
    }
    return displayWeight;
  }

  formatWeight(weightKg: number, unit?: WeightUnit): string {
    const activeUnit = unit ?? this.getSettings().weightUnit;
    return `${this.toDisplayWeight(weightKg, activeUnit)} ${activeUnit}`;
  }

  calculateEstimated1RM(weight: number, reps: number, formula?: OneRmFormula): number {
    if (!Number.isFinite(weight) || weight <= 0) return 0;
    if (!Number.isFinite(reps) || reps <= 1) {
      return Math.round(weight * 10) / 10;
    }

    const activeFormula = formula ?? this.getSettings().oneRmFormula;
    let raw1RM = weight;

    if (activeFormula === 'brzycki') {
      const safeReps = Math.min(reps, 36);
      raw1RM = (weight * 36) / (37 - safeReps);
    } else if (activeFormula === 'lander') {
      const safeReps = Math.min(reps, 37);
      raw1RM = (100 * weight) / (101.3 - 2.67123 * safeReps);
    } else {
      raw1RM = weight * (1 + reps / 30);
    }

    return Math.round(raw1RM * 10) / 10;
  }

  getOneRmFormulaLabel(formula?: OneRmFormula): string {
    const activeFormula = formula ?? this.getSettings().oneRmFormula;
    const found = ONE_RM_FORMULAS.find((f) => f.id === activeFormula);
    return found ? found.name : 'Epley';
  }
}

export const settingsService = new SettingsService();
