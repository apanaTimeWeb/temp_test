// RESPONSIBILITY: Internal TypeScript contracts for fines actor scope, filters, SQL rows, and write inputs.
// FLOW: controllers | services | repositories | mappers -> manager-finance-fines-payments.types.ts

import type {
  ManagerFineLiveStatus,
  ManagerFinePaymentMode,
  ManagerFineType,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-constants/manager-finance-fines-payments.constants.js';

export interface ManagerFinesActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}

export interface ManagerFinesListFilters {
  readonly branchId?: string;
  readonly status?: ManagerFineLiveStatus;
  readonly fineType?: ManagerFineType;
  readonly timeHorizon?: 'all' | 'today' | 'this_week' | 'this_month' | 'custom';
  readonly fromDate?: string;
  readonly toDate?: string;
  readonly businessDate?: string;
  readonly search?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface ManagerFineSqlRow {
  readonly id: string;
  readonly branchId: string;
  readonly memberId: string;
  readonly smartId: string | null;
  readonly studentName: string;
  readonly phone: string | null;
  readonly email: string | null;
  readonly planName: string | null;
  readonly paymentId: string | null;
  readonly receiptNumber: string | null;
  readonly txnId: string | null;
  readonly paymentMode: string | null;
  readonly collectedBy: string | null;
  readonly fineType: string;
  readonly amountMinorText: string;
  readonly waivedMinorText: string;
  readonly paidMinorText: string;
  readonly currency: string;
  readonly daysOverdue: number | string;
  readonly dueDate: string | null;
  readonly waiveReason: string | null;
  readonly status: string;
  readonly paidAt: string | null;
  readonly addToRenewal?: boolean | null;
}

export interface ManagerFineLockedRow {
  readonly id: string;
  readonly branch_id: string;
  readonly member_id: string;
  readonly amount_minor_text: string;
  readonly waived_minor_text: string;
  readonly paid_minor_text: string;
  readonly currency: string;
  readonly status: ManagerFineLiveStatus;
}

export interface ManagerFineWaiveInput {
  readonly waiveAmountMinor?: number;
  readonly reason: string;
}

export interface ManagerFineCollectInput {
  readonly mode: ManagerFinePaymentMode;
  readonly amountPaidMinor?: number;
  readonly txnId?: string;
  readonly receivedBy: string;
  readonly remark: string;
  readonly businessDate: string;
}
