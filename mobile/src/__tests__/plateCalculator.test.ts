import { describe, expect, it } from '@jest/globals';
import {
  calculatePlateSetup,
  inferDefaultBarWeight,
} from '../utils/plateCalculator';

describe('plateCalculator', () => {
  describe('calculatePlateSetup', () => {
    it('calcula montagem olímpica padrão em kg para 100 kg (barra 20 kg)', () => {
      const result = calculatePlateSetup({
        targetWeight: 100,
        barWeight: 20,
        unit: 'kg',
      });

      expect(result.belowBar).toBe(false);
      expect(result.weightPerSide).toBe(40);
      expect(result.achievedTotal).toBe(100);
      expect(result.remainderTotal).toBe(0);
      expect(result.groupedSummary).toEqual([
        { weight: 25, count: 1 },
        { weight: 15, count: 1 },
      ]);
    });

    it('calcula montagem padrão em lb para 135 lb (barra 45 lb)', () => {
      const result = calculatePlateSetup({
        targetWeight: 135,
        barWeight: 45,
        unit: 'lb',
      });

      expect(result.weightPerSide).toBe(45);
      expect(result.achievedTotal).toBe(135);
      expect(result.remainderTotal).toBe(0);
      expect(result.groupedSummary).toEqual([{ weight: 45, count: 1 }]);
    });

    it('respeita filtro de anilhas indisponíveis na academia', () => {
      const result = calculatePlateSetup({
        targetWeight: 100,
        barWeight: 20,
        unit: 'kg',
        enabledPlates: [20, 10, 5, 2.5, 1.25], // sem anilhas de 25 e 15
      });

      expect(result.weightPerSide).toBe(40);
      expect(result.achievedTotal).toBe(100);
      expect(result.groupedSummary).toEqual([{ weight: 20, count: 2 }]);
    });

    it('reporta diferença quando o alvo não é divisível pelas anilhas ativas', () => {
      const result = calculatePlateSetup({
        targetWeight: 61,
        barWeight: 20,
        unit: 'kg',
      });

      expect(result.achievedTotal).toBe(60);
      expect(result.remainderTotal).toBe(1);
      expect(result.belowBar).toBe(false);
    });

    it('sinaliza belowBar quando o peso alvo é menor que o peso da barra', () => {
      const result = calculatePlateSetup({
        targetWeight: 15,
        barWeight: 20,
        unit: 'kg',
      });

      expect(result.belowBar).toBe(true);
      expect(result.perSidePlates).toEqual([]);
      expect(result.achievedTotal).toBe(20);
    });
  });

  describe('inferDefaultBarWeight', () => {
    it('infere barra adequada em kg e lb conforme carga inicial', () => {
      expect(inferDefaultBarWeight('kg', 80)).toBe(20);
      expect(inferDefaultBarWeight('kg', 14)).toBe(10);
      expect(inferDefaultBarWeight('kg', 8)).toBe(0);

      expect(inferDefaultBarWeight('lb', 135)).toBe(45);
      expect(inferDefaultBarWeight('lb', 30)).toBe(25);
      expect(inferDefaultBarWeight('lb', 15)).toBe(0);
    });
  });
});