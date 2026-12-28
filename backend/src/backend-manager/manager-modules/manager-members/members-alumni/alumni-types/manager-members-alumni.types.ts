// RESPONSIBILITY: Internal TypeScript contracts for alumni actor scope, filters, SQL rows, and writes.
// FLOW: controllers | services | repositories | mappers -> manager-members-alumni.types.ts

import type {
  ManagerAlumniDepositStatusValue,
  ManagerAlumniStatusValue,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-constants/manager-members-alumni.constants.js';

export interface ManagerAlumniActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}

export interface ManagerAlumniListFilters {
  readonly branchId?: string;
  readonly search?: string;
  readonly year?: number;
  readonly status?: ManagerAlumniStatusValue;
  readonly examStatus?: 'UPSC' | 'Banking' | 'CA' | 'PSC' | 'Technical';
  readonly page?: number;
  readonly limit?: number;
}

export interface ManagerAlumniSqlRow {
  readonly id: string;
  readonly branch_id: string;
  readonly member_id: string;
  readonly member_code?: string | null;
  readonly name: string;
  readonly phone: string | null;
  readonly left_date: string;
  readonly duration_label: string | null;
  readonly exam_name: string | null;
  readonly current_status: string;
  readonly designation: string | null;
  readonly testimonial: string | null;
  readonly deposit_settlement_status: string;
  readonly deposit_amount_minor_text: string;
  readonly live_held_deposit_minor_text?: string | null;
  readonly currency: string;
}

export interface ManagerAlumniActiveMemberRow {
  readonly id: string;
  readonly memberCode: string | null;
  readonly name: string;
  readonly phone: string | null;
  readonly department: string | null;
  readonly status: string;
  readonly seat: string | null;
  readonly heldDepositMinorText: string;
  readonly dueFeeMinorText?: string | null;
  readonly unpaidFineMinorText?: string | null;
}

export interface ManagerAlumniActiveMemberItem {
  readonly id: string;
  readonly memberCode: string;
  readonly name: string;
  readonly phone: string;
  readonly department: string | null;
  readonly status: string;
  readonly seat: string | null;
  readonly heldDepositMinor: number;
  readonly securityDeposit: number;
  readonly dueFeeMinor?: number;
  readonly unpaidFineMinor?: number;
}

export interface ManagerAlumniArchiveInput {
  readonly memberId: string;
  readonly leftDate: string;
  readonly duration: string;
  readonly exam: string;
  readonly currentStatus: ManagerAlumniStatusValue;
  readonly designation: string | null;
  readonly testimonial: string | null;
  readonly depositSettlementStatus: ManagerAlumniDepositStatusValue;
  readonly depositAmountMinor: number;
}
