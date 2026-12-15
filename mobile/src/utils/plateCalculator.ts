import type { WeightUnit } from '../services/settingsService';

export interface PlateSpec {
  weight: number;
  label: string;
  color: string;
  textColor: string;
  height: number;
  width: number;
}

export interface PlateSummaryItem {
  weight: number;
  count: number;
}

export interface PlateCalculationInput {
  targetWeight: number;
  barWeight: number;
  unit: WeightUnit;
  enabledPlates?: number[];
}

export interface PlateCalculationResult {
  perSidePlates: PlateSpec[];
  groupedSummary: PlateSummaryItem[];
  weightPerSide: number;
  achievedTotal: number;
  remainderTotal: number;
  belowBar: boolean;
}

export const PLATES_BY_UNIT: Record<WeightUnit, PlateSpec[]> = {
  kg: [
    { weight: 25, label: '25', color: '#EF4444', textColor: '#FFFFFF', height: 96, width: 18 },
    { weight: 20, label: '20', color: '#3B82F6', textColor: '#FFFFFF', height: 90, width: 17 },
    { weight: 15, label: '15', color: '#EAB308', textColor: '#000000', height: 80, width: 16 },
    { weight: 10, label: '10', color: '#22C55E', textColor: '#000000', height: 70, width: 15 },
    { weight: 5, label: '5', color: '#E2E8F0', textColor: '#000000', height: 58, width: 14 },
    {
      weight: 2.5,
      label: '2.5',
      color: '#94A3B8',
      textColor: '#000000',
      height: 48,
      width: 14,
    },
    {
      weight: 1.25,
      label: '1.25',
      color: '#38BDF8',
      textColor: '#000000',
      height: 40,
      width: 14,
    },
  ],
  lb: [
    { weight: 45, label: '45', color: '#3B82F6', textColor: '#FFFFFF', height: 96, width: 18 },
    { weight: 35, label: '35', color: '#EAB308', textColor: '#000000', height: 86, width: 17 },
    { weight: 25, label: '25', color: '#22C55E', textColor: '#000000', height: 76, width: 16 },
    { weight: 10, label: '10', color: '#E2E8F0', textColor: '#000000', height: 64, width: 15 },
    { weight: 5, label: '5', color: '#EF4444', textColor: '#FFFFFF', height: 52, width: 14 },
    {
      weight: 2.5,
      label: '2.5',
      color: '#94A3B8',
      textColor: '#000000',
      height: 42,
      width: 14,
    },
  ],
};

export const BAR_PRESETS_BY_UNIT: Record<WeightUnit, { label: string; weight: number }[]> = {
  kg: [
    { label: '20 kg (Olímpica)', weight: 20 },
    { label: '15 kg (Técnica)', weight: 15 },
    { label: '12 kg (Reta)', weight: 12 },
    { label: '10 kg (Barra W)', weight: 10 },
    { label: '0 kg (Sem barra)', weight: 0 },
  ],
  lb: [
    { label: '45 lb (Olímpica)', weight: 45 },
    { label: '35 lb (Técnica)', weight: 35 },
    { label: '25 lb (Barra W)', weight: 25 },
    { label: '0 lb (Sem barra)', weight: 0 },
  ],
};

export const STEP_DELTAS_BY_UNIT: Record<WeightUnit, [number, number]> = {
  kg: [2.5, 5],
  lb: [5, 10],
};

export const DEFAULT_ENABLED_PLATES: Record<WeightUnit, number[]> = {
  kg: [25, 20, 15, 10, 5, 2.5, 1.25],
  lb: [45, 35, 25, 10, 5, 2.5],
};

export function inferDefaultBarWeight(unit: WeightUnit, targetWeight: number): number {
  if (unit === 'lb') {
    if (targetWeight > 0 && targetWeight < 45) {
      return targetWeight >= 25 ? 25 : 0;
    }
    return 45;
  }

  if (targetWeight > 0 && targetWeight < 20) {
    return targetWeight >= 10 ? 10 : 0;
  }
  return 20;
}

export function calculatePlateSetup({
  targetWeight,
  barWeight,
  unit,
  enabledPlates,
}: PlateCalculationInput): PlateCalculationResult {
  const safeTarget = Number.isFinite(targetWeight) && targetWeight > 0 ? targetWeight : 0;
  const safeBar = Number.isFinite(barWeight) && barWeight >= 0 ? barWeight : 0;
  const activeWeights = enabledPlates ?? DEFAULT_ENABLED_PLATES[unit];

  const available = PLATES_BY_UNIT[unit]
    .filter((p) => activeWeights.includes(p.weight))
    .sort((a, b) => b.weight - a.weight);

  if (safeTarget <= safeBar) {
    return {
      perSidePlates: [],
      groupedSummary: [],
      weightPerSide: 0,
      achievedTotal: safeBar,
      remainderTotal: Math.max(0, Math.round((safeTarget - safeBar) * 100) / 100),
      belowBar: safeTarget > 0 && safeTarget < safeBar,
    };
  }

  let remainingPerSide = (safeTarget - safeBar) / 2;
  const perSidePlates: PlateSpec[] = [];
  const counts = new Map<number, number>();

  for (const plate of available) {
    while (remainingPerSide + 1e-6 >= plate.weight) {
      perSidePlates.push(plate);
      counts.set(plate.weight, (counts.get(plate.weight) || 0) + 1);
      remainingPerSide = Math.round((remainingPerSide - plate.weight) * 1000) / 1000;
    }
  }

  const weightPerSide =
    Math.round(perSidePlates.reduce((acc, p) => acc + p.weight, 0) * 100) / 100;
  const achievedTotal = Math.round((safeBar + weightPerSide * 2) * 100) / 100;
  const remainderTotal = Math.round((safeTarget - achievedTotal) * 100) / 100;

  const groupedSummary = Array.from(counts.entries()).map(([weight, count]) => ({
    weight,
    count,
  }));

  return {
    perSidePlates,
    groupedSummary,
    weightPerSide,
    achievedTotal,
    remainderTotal,
    belowBar: false,
  };
}
