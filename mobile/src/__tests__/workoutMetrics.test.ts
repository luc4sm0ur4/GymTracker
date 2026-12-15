import { describe, expect, it } from '@jest/globals';
import {
  parseNumericInput,
  calculateSetVolumeKg,
  calculateSessionTotalVolumeKg,
  evaluatePersonalRecord,
  estimateOneRepMax,
} from '../utils/workoutMetrics';

describe('workoutMetrics', () => {
  it('normaliza entradas numéricas com vírgula ou ponto', () => {
    expect(parseNumericInput('82,5')).toBe(82.5);
    expect(parseNumericInput('40.25')).toBe(40.25);
    expect(parseNumericInput('-10')).toBe(0);
    expect(parseNumericInput('invalido')).toBe(0);
  });

  it('calcula volume total ignorando séries incompletas e aquecimento', () => {
    const sets = [
      { weight_kg: '40', reps_completed: '12', set_type: 'warmup' as const, completed: true },
      { weight_kg: '80', reps_completed: '10', set_type: 'normal' as const, completed: true },
      { weight_kg: '90', reps_completed: '6', set_type: 'failure' as const, completed: true },
      { weight_kg: '100', reps_completed: '5', set_type: 'normal' as const, completed: false },
    ];

    expect(calculateSetVolumeKg('80', '10')).toBe(800);
    expect(calculateSessionTotalVolumeKg(sets)).toBe(1340); // 800 + 540
  });

  it('avalia PR ignorando séries de aquecimento mesmo com carga alta', () => {
    const setsWithHeavyWarmup = [
      { weight_kg: '120', reps_completed: '2', set_type: 'warmup' as const, completed: true },
      { weight_kg: '95', reps_completed: '8', set_type: 'normal' as const, completed: true },
    ];

    const noPr = evaluatePersonalRecord(setsWithHeavyWarmup, 100);
    expect(noPr.isNewPR).toBe(false);
    expect(noPr.effectivePrKg).toBe(100);

    const newPr = evaluatePersonalRecord(
      [
        ...setsWithHeavyWarmup,
        {
          weight_kg: '105',
          reps_completed: '4',
          set_type: 'failure' as const,
          completed: true,
        },
      ],
      100
    );
    expect(newPr.isNewPR).toBe(true);
    expect(newPr.bestSessionKg).toBe(105);
    expect(newPr.effectivePrKg).toBe(105);
  });

  it('estima 1RM pelas fórmulas Epley, Brzycki e Lander', () => {
    expect(estimateOneRepMax(100, 1, 'epley')).toBe(100);
    expect(estimateOneRepMax(100, 10, 'epley')).toBe(133.3);
    expect(estimateOneRepMax(100, 10, 'brzycki')).toBe(133.3);
    expect(estimateOneRepMax(100, 10, 'lander')).toBe(134.1);
  });
});
