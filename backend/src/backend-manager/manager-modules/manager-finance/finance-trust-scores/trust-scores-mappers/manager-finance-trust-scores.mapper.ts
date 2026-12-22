// RESPONSIBILITY: Pure SQL-row to domain mapper clamping trust score metrics safely (Rule 89).
// FLOW: repository -> ManagerFinanceTrustScoresMapper -> ManagerFinanceTrustScoreDomain

import type { ManagerFinanceTrustScoreDomain } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-domain/manager-finance-trust-scores.domain.js';
import type { ManagerTrustScoreSqlRow } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-types/manager-finance-trust-scores.types.js';

function toNonNegInt(raw: number | string | null | undefined, max?: number): number {
  const n = Number(raw ?? 0);
  if (!Number.isFinite(n) || n < 0) return 0;
  const intVal = Math.trunc(n);
  return max !== undefined ? Math.min(max, intVal) : intVal;
}

export class ManagerFinanceTrustScoresMapper {
  static toDomain(row: ManagerTrustScoreSqlRow): ManagerFinanceTrustScoreDomain {
    return {
      id: row.id,
      branchId: row.branchId,
      memberId: row.memberId,
      smartId: row.smartId ?? '',
      studentName: row.studentName,
      phone: row.phone ?? '',
      shift: row.shift || 'Full Day',
      trustScore: toNonNegInt(row.trustScore, 100),
      totalPromises: toNonNegInt(row.totalPromises),
      timesChanged: toNonNegInt(row.timesChanged),
      fulfilledCount: toNonNegInt(row.fulfilledCount),
      badge: row.badge,
    };
  }
}
