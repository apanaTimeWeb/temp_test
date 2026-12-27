// RESPONSIBILITY: Single canonical member trust-score formula and badge tier thresholds shared by all Finance writers.
// FLOW: finance-collect-fee | finance-payment-promises -> trust-score.utils.ts

export type MemberTrustBadge = 'RELIABLE' | 'MODERATE' | 'LOW';

export const TRUST_SCORE_RELIABLE_MIN = 75;
export const TRUST_SCORE_MODERATE_MIN = 45;
export const TRUST_SCORE_UNRATED_BASELINE = 50;

/**
 * Computes member payment reliability score (0..100) and canonical DB badge enum.
 * Members with zero resolved/changed promise history receive a neutral 50/MODERATE baseline
 * (DB CHECK forbids NULL and restricts badge to RELIABLE | MODERATE | LOW).
 * Formula with history: clamp(100 - changed * 5 - broken * 20 + fulfilled * 2, 0, 100).
 */
export function computeMemberTrustScore(
  changed: number,
  broken: number,
  fulfilled: number,
): { score: number; badge: MemberTrustBadge } {
  if (changed === 0 && broken === 0 && fulfilled === 0) {
    return { score: TRUST_SCORE_UNRATED_BASELINE, badge: 'MODERATE' };
  }
  const score = Math.min(100, Math.max(0, 100 - changed * 5 - broken * 20 + fulfilled * 2));
  const badge: MemberTrustBadge =
    score >= TRUST_SCORE_RELIABLE_MIN
      ? 'RELIABLE'
      : score >= TRUST_SCORE_MODERATE_MIN
        ? 'MODERATE'
        : 'LOW';
  return { score, badge };
}
