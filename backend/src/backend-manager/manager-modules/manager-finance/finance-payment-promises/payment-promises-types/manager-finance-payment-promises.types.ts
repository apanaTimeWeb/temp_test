// RESPONSIBILITY: Internal TypeScript contracts for payment promise actor scope, filters, SQL rows, and write inputs.
// FLOW: controllers | services | repositories | mappers -> manager-finance-payment-promises.types.ts

import type { ManagerPaymentPromiseLiveStatus } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-constants/manager-finance-payment-promises.constants.js';

export interface ManagerPtpActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}

export interface ManagerPtpListFilters {
  readonly branchId?: string;
  readonly status?: ManagerPaymentPromiseLiveStatus;
  readonly search?: string;
  readonly page?: number;
  readonly limit?: number;
  readonly businessDate: string;
}

export interface ManagerPtpSqlRow {
  readonly id: string;
  readonly branchId: string;
  readonly memberId: string;
  readonly smartId: string | null;
  readonly studentName: string;
  readonly phone: string | null;
  readonly promisedAmountMinorText: string;
  readonly currency: string;
  readonly expectedDate: string;
  readonly daysUntilDue: number | string;
  readonly timesChanged: number | string;
  readonly status: string;
  readonly fulfilledDate: string | null;
  readonly notes: string | null;
}

export interface ManagerPtpCandidateSqlRow {
  readonly id: string;
  readonly smartId: string | null;
  readonly name: string;
  readonly phone: string | null;
  readonly seat: string | null;
  readonly status: string;
  readonly dueFeeMinorText: string;
}

export interface ManagerPtpLockedRow {
  readonly id: string;
  readonly branch_id: string;
  readonly member_id: string;
  readonly promised_amount_minor_text: string;
  readonly expected_date: string;
  readonly currency: string;
  readonly status: ManagerPaymentPromiseLiveStatus;
}

export interface ManagerPtpCreateInput {
  readonly memberId: string;
  readonly promisedAmountMinor: number;
  readonly expectedDate: string;
  readonly notes: string | null;
  readonly businessDate: string;
}

export interface ManagerPtpUpdateInput {
  readonly expectedDate?: string;
  readonly promisedAmountMinor?: number;
  readonly notes?: string | null;
  readonly businessDate: string;
}
