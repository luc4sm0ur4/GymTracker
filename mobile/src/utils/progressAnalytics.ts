import { settingsService, WeightUnit, OneRmFormula } from '../services/settingsService';
import type { ChartDataPoint } from '../components/ProgressChart';

export type MetricType = 'max_weight' | 'estimated_1rm' | 'total_volume';
export type ProgressDateLanguage = 'pt-BR' | 'en';

export interface BuildChartDataOptions {
  setsCountLabel?: (count: number) => string;
}

export interface ProgressExerciseOption {
  exercise_id: number;
  exercise_name: string;
  category: string;
  session_count: number;
}

export interface NormalizedHistoryEntry {
  sessionId: number;
  rawDate: string;
  formattedDate: string;
  shortDate: string;
  maxWeight: number;
  estimated1RM: number;
  totalVolume: number;
  bestSetLabel: string;
  setsCount: number;
}

export interface ProgressKpis {
  prWeight: number;
  best1RM: number;
  bestVolume: number;
  growthPct: number;
}

export function formatProgressDates(
  raw: string,
  language: ProgressDateLanguage = 'pt-BR'
): {
  formattedDate: string;
  shortDate: string;
} {
  const safeIso = raw.includes('T') ? raw : raw.replace(' ', 'T');
  const parsed = new Date(safeIso);
  if (Number.isNaN(parsed.getTime())) {
    return { formattedDate: raw, shortDate: raw.slice(0, 5) };
  }
  const day = parsed.getDate().toString().padStart(2, '0');
  const month = (parsed.getMonth() + 1).toString().padStart(2, '0');
  const year = parsed.getFullYear().toString().slice(-2);
  if (language === 'en') {
    return {
      formattedDate: `${month}/${day}/${year}`,
      shortDate: `${month}/${day}`,
    };
  }
  return {
    formattedDate: `${day}/${month}/${year}`,
    shortDate: `${day}/${month}`,
  };
}

export function normalizeExerciseHistory(
  rawHistory: Record<string, unknown>[],
  unit: WeightUnit,
  formula: OneRmFormula,
  language: ProgressDateLanguage = 'pt-BR'
): NormalizedHistoryEntry[] {
  return rawHistory.map((item, idx) => {
    const rawDate = String(item.date ?? item.start_time ?? item.created_at ?? '');
    const { formattedDate, shortDate } = formatProgressDates(rawDate, language);

    const rawMaxWeightKg =
      Number(item.max_weight ?? item.maxWeight ?? item.weight_kg ?? 0) || 0;
    const bestReps = Number(item.best_reps ?? item.reps_completed ?? 0) || 0;
    const rawTotalVolumeKg = Number(item.total_volume ?? item.totalVolume ?? 0) || 0;

    const maxWeight = settingsService.toDisplayWeight(rawMaxWeightKg, unit);
    const totalVolume = settingsService.toDisplayWeight(rawTotalVolumeKg, unit);

    const estimated1RM =
      bestReps > 0
        ? settingsService.calculateEstimated1RM(maxWeight, bestReps, formula)
        : settingsService.toDisplayWeight(
            Number(item.estimated_1rm ?? item.estimated1RM ?? rawMaxWeightKg) || 0,
            unit
          );

    const setsCount = Number(item.sets_count ?? item.setsCount ?? 0) || 0;
    const bestSetLabel =
      bestReps > 0 ? `${maxWeight} ${unit} × ${bestReps}` : `${maxWeight} ${unit}`;

    return {
      sessionId: Number(item.session_id ?? item.id ?? idx + 1),
      rawDate,
      formattedDate,
      shortDate,
      maxWeight,
      estimated1RM,
      totalVolume,
      bestSetLabel,
      setsCount,
    };
  });
}

export function computeProgressKpis(history: NormalizedHistoryEntry[]): ProgressKpis {
  if (history.length === 0) {
    return { prWeight: 0, best1RM: 0, bestVolume: 0, growthPct: 0 };
  }

  const prWeight = Math.max(...history.map((h) => h.maxWeight));
  const best1RM = Math.max(...history.map((h) => h.estimated1RM));
  const bestVolume = Math.max(...history.map((h) => h.totalVolume));

  const firstVal = history[0].maxWeight;
  const lastVal = history[history.length - 1].maxWeight;
  const growthPct = firstVal > 0 ? Math.round(((lastVal - firstVal) / firstVal) * 100) : 0;

  return { prWeight, best1RM, bestVolume, growthPct };
}

export function buildProgressChartData(
  history: NormalizedHistoryEntry[],
  metric: MetricType,
  options?: BuildChartDataOptions
): ChartDataPoint[] {
  const formatSetsCount = options?.setsCountLabel ?? ((count: number) => `${count} séries`);

  return history.map((entry) => {
    if (metric === 'max_weight') {
      return {
        date: entry.formattedDate,
        shortDate: entry.shortDate,
        value: entry.maxWeight,
        secondaryLabel: entry.bestSetLabel,
      };
    }
    if (metric === 'estimated_1rm') {
      return {
        date: entry.formattedDate,
        shortDate: entry.shortDate,
        value: entry.estimated1RM,
        secondaryLabel: `Base: ${entry.bestSetLabel}`,
      };
    }
    return {
      date: entry.formattedDate,
      shortDate: entry.shortDate,
      value: entry.totalVolume,
      secondaryLabel:
        entry.setsCount > 0 ? formatSetsCount(entry.setsCount) : entry.bestSetLabel,
    };
  });
}

export function formatCompactVolume(volume: number, unit: WeightUnit): string {
  if (volume >= 1000) {
    return `${(volume / 1000).toFixed(1)}${unit === 'kg' ? 't' : 'klb'}`;
  }
  return `${volume}${unit}`;
}
