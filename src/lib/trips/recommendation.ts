/**
 * Moyeo recommendation scoring v0.1.
 *
 * All input signals must already be normalized to 0..100 within the same
 * region + place category + observation window. Missing data is null/undefined,
 * not zero. A verified absence of a recognition can be represented as 0.
 */

export const RECOMMENDATION_VERSION = "0.1";
export const NEUTRAL_SCORE = 50;
export const MIN_COMPARABLE_COHORT_SIZE = 5;

export const RECOMMENDATION_WEIGHTS = {
  popularity: {
    weight: 50,
    metrics: {
      instagramBuzz: 15,
      naverMention: 10,
      googlePopularity: 10,
      tourismDemand: 10,
      tripadvisorPopularity: 5,
    },
  },
  quality: {
    weight: 25,
    metrics: {
      googleRating: 15,
      tripadvisorRating: 10,
    },
  },
  authority: {
    weight: 15,
    metrics: {
      officialRecognition: 15,
    },
  },
  trend: {
    weight: 10,
    metrics: {
      instagramGrowth: 5,
      naverSearchGrowth: 5,
    },
  },
} as const;

export type RecommendationMetric = keyof typeof RECOMMENDATION_WEIGHTS.popularity.metrics
  | keyof typeof RECOMMENDATION_WEIGHTS.quality.metrics
  | keyof typeof RECOMMENDATION_WEIGHTS.authority.metrics
  | keyof typeof RECOMMENDATION_WEIGHTS.trend.metrics;

export type RecommendationSignals = Partial<Record<RecommendationMetric, number | null>>;

export type RecommendationConfidence = "high" | "medium" | "low" | "none";

export type RecommendationGroupKey = keyof typeof RECOMMENDATION_WEIGHTS;

export type RecommendationScore = {
  version: typeof RECOMMENDATION_VERSION;
  score: number | null;
  observedScore: number | null;
  coveragePct: number;
  confidence: RecommendationConfidence;
  breakdown: Record<RecommendationGroupKey, {
    score: number | null;
    coveragePct: number;
  }>;
};

const round = (value: number) => Math.round(value * 10) / 10;
const isNormalizedScore = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100;

function confidenceFor(coveragePct: number): RecommendationConfidence {
  if (coveragePct >= 75) return "high";
  if (coveragePct >= 45) return "medium";
  if (coveragePct > 0) return "low";
  return "none";
}

/**
 * Missing signals receive a neutral prior (50), not zero.
 * This prevents places from being punished simply because a provider has no data.
 * coveragePct makes the amount of supporting evidence visible separately.
 */
export function scorePlaceRecommendation(signals: RecommendationSignals): RecommendationScore {
  let totalWeightedScore = 0;
  let totalObservedWeight = 0;
  let totalObservedValue = 0;

  const breakdown = {} as RecommendationScore["breakdown"];

  for (const [groupName, group] of Object.entries(RECOMMENDATION_WEIGHTS) as [
    RecommendationGroupKey,
    (typeof RECOMMENDATION_WEIGHTS)[RecommendationGroupKey],
  ][]) {
    let groupObservedWeight = 0;
    let groupObservedValue = 0;

    for (const [metricName, metricWeight] of Object.entries(group.metrics) as [
      RecommendationMetric,
      number,
    ][]) {
      const value = signals[metricName];
      if (!isNormalizedScore(value)) continue;

      groupObservedWeight += metricWeight;
      groupObservedValue += value * metricWeight;
    }

    const groupCoverage = groupObservedWeight / group.weight;
    const groupScore = groupObservedWeight > 0
      ? (groupObservedValue + NEUTRAL_SCORE * (group.weight - groupObservedWeight)) / group.weight
      : null;

    breakdown[groupName] = {
      score: groupScore === null ? null : round(groupScore),
      coveragePct: round(groupCoverage * 100),
    };

    if (groupScore !== null) {
      totalWeightedScore += groupScore * group.weight;
      totalObservedWeight += groupObservedWeight;
      totalObservedValue += groupObservedValue;
    } else {
      totalWeightedScore += NEUTRAL_SCORE * group.weight;
    }
  }

  const coveragePct = round(totalObservedWeight);
  const hasAnySignal = totalObservedWeight > 0;

  return {
    version: RECOMMENDATION_VERSION,
    score: hasAnySignal ? round(totalWeightedScore / 100) : null,
    observedScore: hasAnySignal ? round(totalObservedValue / totalObservedWeight) : null,
    coveragePct,
    confidence: confidenceFor(coveragePct),
    breakdown,
  };
}

/**
 * Convert a raw metric to a percentile score within a comparable cohort.
 * peerValues excludes the current place and must use the same region, category and time window.
 * Small cohorts are ignored to avoid unstable 0/100 scores. Tied values receive the average rank.
 */
export function percentileScore(value: number, peers: number[]): number | null {
  if (!Number.isFinite(value)) return null;

  const cohort = [...peers.filter(Number.isFinite), value];
  if (cohort.length < MIN_COMPARABLE_COHORT_SIZE) return null;

  const lowerCount = cohort.filter((peer) => peer < value).length;
  const equalCount = cohort.filter((peer) => peer === value).length;
  const averageRank = lowerCount + (equalCount - 1) / 2;

  return round((averageRank / (cohort.length - 1)) * 100);
}

/**
 * Bayesian rating shrinkage reduces the effect of tiny review samples.
 * Pass a provider/category/region cohort mean as priorMean (1..5).
 * Returns a rating on the original 1..5 scale; normalize it separately afterward.
 */
export function bayesianAdjustedRating(
  rating: number,
  reviewCount: number,
  priorMean: number,
  priorReviewCount = 30,
): number | null {
  if (
    !Number.isFinite(rating) || rating < 1 || rating > 5 ||
    !Number.isFinite(reviewCount) || reviewCount <= 0 ||
    !Number.isFinite(priorMean) || priorMean < 1 || priorMean > 5 ||
    !Number.isFinite(priorReviewCount) || priorReviewCount < 0
  ) {
    return null;
  }

  return round(
    (reviewCount * rating + priorReviewCount * priorMean) /
      (reviewCount + priorReviewCount),
  );
}

/**
 * Convert a 1-based rank from a provider's ordered result set to 0..100.
 * This is a relative ranking signal, not an absolute popularity measurement.
 */
export function rankPercentileScore(rank: number, resultCount: number): number | null {
  if (
    !Number.isInteger(rank) || !Number.isInteger(resultCount) ||
    resultCount < MIN_COMPARABLE_COHORT_SIZE || rank < 1 || rank > resultCount
  ) {
    return null;
  }
  return round(((resultCount - rank) / (resultCount - 1)) * 100);
}
