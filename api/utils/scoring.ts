// Pure scoring rules (no database access). See CLAUDE.md sections 2.2 and 2.3.

export const RESULT_BAND_KEYS = ['ponto_de_partida', 'em_construcao', 'bom_caminho', 'reta_final'] as const;
export type ResultBandKey = (typeof RESULT_BAND_KEYS)[number];

export interface ResultBandDefinition {
  key: ResultBandKey;
  label: string;
  min: number;
  max: number;
  message: string;
}

export interface ResultBandResult {
  key: ResultBandKey;
  label: string;
  message: string;
}

export const RESULT_BANDS: readonly ResultBandDefinition[] = [
  {
    key: 'ponto_de_partida',
    label: 'Ponto de partida',
    min: 0,
    max: 30,
    message: 'Você está começando. Uma rotina estruturada faz a maior diferença agora.',
  },
  {
    key: 'em_construcao',
    label: 'Em construção',
    min: 31,
    max: 55,
    message: 'Você já tem base, mas falta consistência para chegar na nota de corte.',
  },
  {
    key: 'bom_caminho',
    label: 'Bom caminho',
    min: 56,
    max: 80,
    message: 'Sua preparação está sólida. O ganho agora vem de ajuste fino.',
  },
  {
    key: 'reta_final',
    label: 'Reta final',
    min: 81,
    max: 100,
    message: 'Você está muito bem posicionado. O foco é manter o ritmo e não perder pontos bobos.',
  },
];

const MIN_SCORE = 0;
const MAX_SCORE = 100;

export interface CalculateScoreInput {
  /** Weight of the chosen option for each answered question. */
  chosenWeights: number[];
  /** Highest weight available for each question of the quiz. */
  maxWeightsPerQuestion: number[];
}

/**
 * score = round(rawScore / maxScore * 100), clamped to [0, 100].
 * Throws if the inputs are inconsistent (different lengths or non-positive max).
 */
export function calculateScore({ chosenWeights, maxWeightsPerQuestion }: CalculateScoreInput): number {
  if (chosenWeights.length !== maxWeightsPerQuestion.length) {
    throw new Error('chosenWeights e maxWeightsPerQuestion devem ter o mesmo tamanho.');
  }

  let rawScore = 0;
  for (const weight of chosenWeights) {
    rawScore += weight;
  }

  let maxScore = 0;
  for (const weight of maxWeightsPerQuestion) {
    maxScore += weight;
  }

  if (maxScore <= 0) {
    throw new Error('A soma dos pesos máximos deve ser maior que zero.');
  }

  const normalized = Math.round((rawScore / maxScore) * MAX_SCORE);
  return clamp(normalized, MIN_SCORE, MAX_SCORE);
}

/**
 * Returns the result band for a score. Scores outside 0..100 are clamped first.
 * Fractional scores are rounded to the nearest integer before matching.
 */
export function getBand(score: number): ResultBandResult {
  const value = Math.round(clamp(score, MIN_SCORE, MAX_SCORE));
  const band = RESULT_BANDS.find((candidate) => value >= candidate.min && value <= candidate.max);

  if (!band) {
    // Unreachable while RESULT_BANDS covers 0..100 without gaps.
    throw new Error(`Nenhuma faixa encontrada para a pontuação ${value}.`);
  }

  return { key: band.key, label: band.label, message: band.message };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
