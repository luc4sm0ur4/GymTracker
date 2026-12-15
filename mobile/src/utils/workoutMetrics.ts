import type { SetType } from '../services/localDbService';

export interface MetricSetInput {
  weight_kg: number | string;
  reps_completed: number | string;
  set_type?: SetType;
  completed?: boolean;
}

export type OneRmFormula = 'epley' | 'brzycki' | 'lander';

export function parseNumericInput(value: number | string | undefined | null): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? value : 0;
  }
  if (typeof value === 'string') {
    const parsed = parseFloat(value.replace(',', '.').trim());
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  }
  return 0;
}

export function calculateSetVolumeKg(
  weightKg: number | string,
  reps: number | string
): number {
  const w = parseNumericInput(weightKg);
  const r = Math.floor(parseNumericInput(reps));
  if (w <= 0 || r <= 0) return 0;
  return Math.round(w * r * 100) / 100;
}

export function calculateSessionTotalVolumeKg(
  sets: MetricSetInput[],
  options: { includeWarmup?: boolean; onlyCompleted?: boolean } = {}
): number {
  const { includeWarmup = false, onlyCompleted = true } = options;

  const total = sets.reduce((sum, set) => {
    if (onlyCompleted && set.completed === false) return sum;
    if (!includeWarmup && set.set_type === 'warmup') return sum;
    return sum + calculateSetVolumeKg(set.weight_kg, set.reps_completed);
  }, 0);

  return Math.round(total * 100) / 100;
}

export function calculateSessionBestWeightKg(
  sets: MetricSetInput[],
  options: { includeWarmup?: boolean; onlyCompleted?: boolean } = {}
): number {
  const { includeWarmup = false, onlyCompleted = true } = options;

  return sets.reduce((maxKg, set) => {
    if (onlyCompleted && set.completed === false) return maxKg;
    if (!includeWarmup && set.set_type === 'warmup') return maxKg;
    const w = parseNumericInput(set.weight_kg);
    return w > maxKg ? w : maxKg;
  }, 0);
}

export function evaluatePersonalRecord(
  sets: MetricSetInput[],
  previousPrKg: number
): {
  bestSessionKg: number;
  effectivePrKg: number;
  isNewPR: boolean;
} {
  const safePrevPr = Number.isFinite(previousPrKg) && previousPrKg > 0 ? previousPrKg : 0;
  const bestSessionKg = calculateSessionBestWeightKg(sets, {
    includeWarmup: false,
    onlyCompleted: true,
  });
  const isNewPR = bestSessionKg > safePrevPr && bestSessionKg > 0;
  const effectivePrKg = isNewPR ? bestSessionKg : safePrevPr;

  return {
    bestSessionKg,
    effectivePrKg,
    isNewPR,
  };
}

export function estimateOneRepMax(
  weight: number,
  reps: number,
  formula: OneRmFormula = 'epley'
): number {
  if (!Number.isFinite(weight) || weight <= 0 || !Number.isFinite(reps) || reps <= 0) {
    return 0;
  }
  if (reps === 1) {
    return Math.round(weight * 10) / 10;
  }

  let raw = 0;
  switch (formula) {
    case 'brzycki':
      raw = reps >= 37 ? weight : weight * (36 / (37 - reps));
      break;
    case 'lander': {
      const denom = 101.3 - 2.67123 * reps;
      raw = denom <= 0 ? weight : (100 * weight) / denom;
      break;
    }
    case 'epley':
    default:
      raw = weight * (1 + reps / 30);
      break;
  }

  return Math.round(raw * 10) / 10;
}
