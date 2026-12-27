// RESPONSIBILITY: Internal TypeScript contracts for auto-suspend actor context, SQL rows, and CSV export.
// FLOW: controllers | services | repositories | mappers -> manager-finance-auto-suspend.types.ts

import type { ManagerAutoSuspendMemberStatus } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-constants/manager-finance-auto-suspend.constants.js';

export interface ManagerAutoSuspendActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}

export interface ManagerAutoSuspendListFilters {
  readonly branchId?: string;
  readonly status?: ManagerAutoSuspendMemberStatus;
  readonly search?: string;
  readonly businessDate: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface ManagerAutoSuspendRow {
  readonly id: string;
  readonly branchId: string;
  readonly smartId: string | null;
  readonly studentName: string;
  readonly phone: string | null;
  readonly seatCode: string | null;
  readonly shift: string;
  readonly lastPaymentDate: string | null;
  readonly daysOverdue: number | string;
  readonly suspendedSince: string | null;
  readonly status: string;
  readonly feeStatus: string;
  readonly dueFeeMinorText: string;
  readonly consecutiveAbsentDays: number | string;
  readonly expiryDate: string | null;
  readonly hasActivePaymentPromise?: boolean;
  readonly reason: string;
}

export interface ManagerAutoSuspendLockedMemberRow {
  readonly id: string;
  readonly branch_id: string;
  readonly seat_id: string | null;
  readonly status: string;
  readonly fee_status: string;
  readonly due_fee_minor_text: string;
  readonly consecutive_absent_days: number | string;
  readonly revision: number | string;
}

export interface ManagerAutoSuspendCsvResult {
  readonly filename: string;
  readonly csv: string;
  readonly count: number;
}
