// RESPONSIBILITY: Internal TypeScript contracts for trust scores actor scope, filters, and SQL rows.
// FLOW: controller | service | repository | mapper -> manager-finance-trust-scores.types.ts

import type { ManagerTrustBadgeValue } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-constants/manager-finance-trust-scores.constants.js';

export interface ManagerTrustScoreActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}

export interface ManagerTrustScoreListFilters {
  readonly branchId?: string;
  readonly badge?: ManagerTrustBadgeValue;
  readonly shift?: string;
  readonly search?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface ManagerTrustScoreSqlRow {
  readonly id: string;
  readonly branchId: string;
  readonly memberId: string;
  readonly smartId: string | null;
  readonly studentName: string;
  readonly phone: string | null;
  readonly shift: string;
  readonly trustScore: number | string;
  readonly totalPromises: number | string;
  readonly timesChanged: number | string;
  readonly fulfilledCount: number | string;
  readonly badge: string;
}
