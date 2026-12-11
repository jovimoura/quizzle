import { describe, expect, it } from 'vitest';
import { RESULT_BANDS, calculateScore, getBand } from '../utils/scoring.js';

const QUIZ_MAX_WEIGHTS = [10, 10, 10, 10, 10, 10, 10, 10, 10, 10];

describe('calculateScore', () => {
  it('returns 100 when every question gets its maximum weight', () => {
    expect(
      calculateScore({ chosenWeights: [...QUIZ_MAX_WEIGHTS], maxWeightsPerQuestion: QUIZ_MAX_WEIGHTS }),
    ).toBe(100);
  });

  it('returns 0 when every chosen weight is zero', () => {
    expect(
      calculateScore({ chosenWeights: QUIZ_MAX_WEIGHTS.map(() => 0), maxWeightsPerQuestion: QUIZ_MAX_WEIGHTS }),
    ).toBe(0);
  });

  it('normalizes against the real maximum when it is not 100', () => {
    expect(calculateScore({ chosenWeights: [5, 0], maxWeightsPerQuestion: [5, 5] })).toBe(50);
    expect(calculateScore({ chosenWeights: [3, 4], maxWeightsPerQuestion: [5, 5] })).toBe(70);
    expect(calculateScore({ chosenWeights: [20], maxWeightsPerQuestion: [40] })).toBe(50);
  });

  it('rounds to the nearest integer', () => {
    expect(calculateScore({ chosenWeights: [1], maxWeightsPerQuestion: [3] })).toBe(33);
    expect(calculateScore({ chosenWeights: [2], maxWeightsPerQuestion: [3] })).toBe(67);
  });

  it('throws when the max score is not positive', () => {
    expect(() => calculateScore({ chosenWeights: [0], maxWeightsPerQuestion: [0] })).toThrow();
    expect(() => calculateScore({ chosenWeights: [], maxWeightsPerQuestion: [] })).toThrow();
  });

  it('throws when chosen weights and max weights have different lengths', () => {
    expect(() => calculateScore({ chosenWeights: [1, 2], maxWeightsPerQuestion: [10] })).toThrow();
  });
});

describe('getBand', () => {
  it('exposes the four bands in order with the documented ranges', () => {
    expect(RESULT_BANDS.map((band) => [band.key, band.min, band.max])).toEqual([
      ['ponto_de_partida', 0, 30],
      ['em_construcao', 31, 55],
      ['bom_caminho', 56, 80],
      ['reta_final', 81, 100],
    ]);
  });

  it.each([
    [0, 'ponto_de_partida'],
    [30, 'ponto_de_partida'],
    [31, 'em_construcao'],
    [55, 'em_construcao'],
    [56, 'bom_caminho'],
    [80, 'bom_caminho'],
    [81, 'reta_final'],
    [100, 'reta_final'],
  ])('maps score %i to band %s', (score, key) => {
    expect(getBand(score).key).toBe(key);
  });

  it('returns label and message of the band', () => {
    expect(getBand(72)).toEqual({
      key: 'bom_caminho',
      label: 'Bom caminho',
      message: 'Sua preparação está sólida. O ganho agora vem de ajuste fino.',
    });
  });

  it('clamps scores outside 0..100 before matching', () => {
    expect(getBand(-5).key).toBe('ponto_de_partida');
    expect(getBand(150).key).toBe('reta_final');
  });
});
