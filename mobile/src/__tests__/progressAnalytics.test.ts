import { describe, expect, it, jest } from '@jest/globals';

import {
  formatProgressDates,
  normalizeExerciseHistory,
  computeProgressKpis,
  buildProgressChartData,
  formatCompactVolume,
} from '../utils/progressAnalytics';

jest.mock('../services/settingsService', () => ({
  settingsService: {
    toDisplayWeight: jest.fn((kg: number, unit: 'kg' | 'lb') =>
      unit === 'lb' ? Math.round(kg * 2.20462 * 10) / 10 : Math.round(kg * 10) / 10
    ),
    calculateEstimated1RM: jest.fn(
      (weight: number, reps: number) => Math.round(weight * (1 + reps / 30) * 10) / 10
    ),
  },
}));

describe('progressAnalytics', () => {
  it('formata timestamps ISO e SQLite em datas curtas e completas', () => {
    expect(formatProgressDates('2026-12-05T14:30:00.000Z')).toEqual({
      formattedDate: '05/12/26',
      shortDate: '05/12',
    });
    expect(formatProgressDates('invalido')).toEqual({
      formattedDate: 'invalido',
      shortDate: 'inval',
    });
  });

  it('normaliza histórico bruto respeitando unidade e fórmula de 1RM', () => {
    const entries = normalizeExerciseHistory(
      [
        {
          session_id: 1,
          date: '2026-11-10T10:00:00.000Z',
          max_weight: 80,
          best_reps: 10,
          total_volume: 2400,
        },
        {
          session_id: 2,
          date: '2026-12-10T10:00:00.000Z',
          max_weight: 100,
          best_reps: 6,
          total_volume: 3000,
        },
      ],
      'kg',
      'epley'
    );

    expect(entries).toHaveLength(2);
    expect(entries[0]).toMatchObject({
      sessionId: 1,
      maxWeight: 80,
      estimated1RM: 106.7,
      totalVolume: 2400,
      bestSetLabel: '80 kg × 10',
    });

    const kpis = computeProgressKpis(entries);
    expect(kpis).toEqual({
      prWeight: 100,
      best1RM: 120,
      bestVolume: 3000,
      growthPct: 25,
    });
  });

  it('mapeia pontos do gráfico conforme a métrica selecionada e formata volume compacto', () => {
    const entries = normalizeExerciseHistory(
      [
        {
          session_id: 1,
          date: '2026-12-10T10:00:00.000Z',
          max_weight: 100,
          best_reps: 5,
          total_volume: 2500,
          sets_count: 4,
        },
      ],
      'kg',
      'epley'
    );

    expect(buildProgressChartData(entries, 'max_weight')[0]).toEqual({
      date: '10/12/26',
      shortDate: '10/12',
      value: 100,
      secondaryLabel: '100 kg × 5',
    });

    expect(buildProgressChartData(entries, 'estimated_1rm')[0].secondaryLabel).toBe(
      'Base: 100 kg × 5'
    );
    expect(buildProgressChartData(entries, 'total_volume')[0].secondaryLabel).toBe(
      '4 séries'
    );

    expect(formatCompactVolume(2500, 'kg')).toBe('2.5t');
    expect(formatCompactVolume(2500, 'lb')).toBe('2.5klb');
    expect(formatCompactVolume(850, 'kg')).toBe('850kg');
  });
});