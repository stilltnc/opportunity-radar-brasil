import { type ScoreWeight, type Opportunity } from "@shared/schema";

// Default weights (sum to 1.0)
export const DEFAULT_WEIGHTS: Record<string, number> = {
  painIntensity: 0.15,
  painFrequency: 0.10,
  urgency: 0.10,
  willingnessToPay: 0.15,
  distributionEase: 0.10,
  icpClarity: 0.08,
  mvpSimplicity: 0.10,
  implementationRisk: 0.07,
  competitiveSaturation: 0.05,
  brazilFit: 0.10,
};

const DIMENSION_KEYS = [
  "painIntensity",
  "painFrequency",
  "urgency",
  "willingnessToPay",
  "distributionEase",
  "icpClarity",
  "mvpSimplicity",
  "implementationRisk",
  "competitiveSaturation",
  "brazilFit",
] as const;

export interface ScoreBreakdown {
  dimension: string;
  value: number;
  weight: number;
  weightedScore: number;
}

/**
 * Calculate total opportunity score.
 * Formula: sum(dimension_value * weight) across all dimensions.
 * Each dimension is 1-10, weights sum to 1.0, producing a 1-10 score.
 */
export function calculateScore(
  opportunity: Partial<Opportunity>,
  weights: Record<string, number>
): { totalScore: number; breakdown: ScoreBreakdown[] } {
  const breakdown: ScoreBreakdown[] = [];
  let totalScore = 0;

  for (const dim of DIMENSION_KEYS) {
    const value = (opportunity as any)[dim] ?? 5;
    const weight = weights[dim] ?? DEFAULT_WEIGHTS[dim] ?? 0.1;
    const weightedScore = value * weight;
    totalScore += weightedScore;
    breakdown.push({ dimension: dim, value, weight, weightedScore });
  }

  // Round to 1 decimal
  totalScore = Math.round(totalScore * 10) / 10;

  return { totalScore, breakdown };
}

/**
 * Calculate Brazil Fit composite score from sub-dimensions.
 * Simple average of all Brazil-specific sub-scores.
 */
export function calculateBrazilFit(opportunity: Partial<Opportunity>): number {
  const keys = [
    "brazilPixNeed",
    "brazilWhatsappFit",
    "brazilPaymentLocal",
    "brazilSmbBehavior",
    "brazilLanguageFit",
    "brazilCulturalFit",
    "brazilRegulatory",
    "brazilTicketFit",
    "brazilAcquisition",
  ] as const;

  let sum = 0;
  let count = 0;
  for (const key of keys) {
    const val = (opportunity as any)[key];
    if (val != null) {
      sum += val;
      count++;
    }
  }

  return count > 0 ? Math.round((sum / count) * 10) / 10 : 5;
}

/**
 * Determine recommendation based on score.
 */
export function getRecommendation(totalScore: number): string {
  if (totalScore >= 7.0) return "build_now";
  if (totalScore >= 4.5) return "monitor";
  return "discard";
}

/**
 * Convert ScoreWeight[] from DB to weights map.
 */
export function weightsFromDb(dbWeights: ScoreWeight[]): Record<string, number> {
  const map: Record<string, number> = { ...DEFAULT_WEIGHTS };
  for (const w of dbWeights) {
    map[w.dimension] = w.weight;
  }
  return map;
}
