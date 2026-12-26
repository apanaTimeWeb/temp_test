// RESPONSIBILITY: Internal TypeScript contracts for security deposits actor scope, filters, SQL rows, and writes.
// FLOW: controllers | services | repositories | mappers -> manager-finance-security-deposits.types.ts

import type {
  ManagerDepositLiveStatus,
  ManagerDepositRefundMode,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-constants/manager-finance-security-deposits.constants.js';

export interface ManagerDepositActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}

export interface ManagerDepositListFilters {
  readonly branchId?: string;
  readonly status?: ManagerDepositLiveStatus;
  readonly search?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface ManagerDepositSqlRow {
  readonly id: string;
  readonly branchId: string;
  readonly memberId: string;
  readonly smartId: string | null;
  readonly studentName: string;
  readonly depositAmountMinorText: string;
  readonly deductionAmountMinorText: string;
  readonly currency: string;
  readonly collectedBy: string | null;
  readonly deductionReason: string | null;
  readonly collectedDate: string | null;
  readonly refundedDate: string | null;
  readonly seatCode: string | null;
  readonly status: string;
}

export interface ManagerDepositLockedRow {
  readonly id: string;
  readonly branch_id: string;
  readonly member_id: string;
  readonly deposit_amount_minor_text: string;
  readonly deduction_amount_minor_text: string;
  readonly currency: string;
  readonly status: ManagerDepositLiveStatus;
}

export interface ManagerDepositDeductInput {
  readonly deductionAmountMinor: number;
  readonly reason: string;
  readonly businessDate: string;
}

export interface ManagerDepositRefundInput {
  readonly mode: ManagerDepositRefundMode;
  readonly reason: string;
  readonly businessDate: string;
  readonly referenceId?: string;
  readonly deductionAmountMinor?: number;
  readonly deductionReason?: string;
}
