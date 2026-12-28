// RESPONSIBILITY: Internal TypeScript contracts for group admission actor scope, SQL rows, options, and writes.
// FLOW: controllers | services | repositories | mappers -> manager-members-group-admission.types.ts

import type { ManagerGroupPaymentMode } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-constants/manager-members-group-admission.constants.js';

export interface ManagerGroupActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}

export interface ManagerGroupSqlRow {
  readonly id: string;
  readonly branch_id: string;
  readonly group_name: string;
  readonly organization_name: string | null;
  readonly coordinator_name: string;
  readonly coordinator_phone: string;
  readonly plan_id: string;
  readonly member_count: number;
  readonly discount_minor: string;
  readonly total_fee_minor: string;
  readonly due_minor?: string | null;
  readonly currency: string;
  readonly status: string;
  readonly created_at?: string;
  readonly shift_name?: string | null;
}

export interface ManagerGroupOptionsPayload {
  readonly branchId?: string;
  readonly plans: ReadonlyArray<{
    id: string;
    name: string;
    priceMinor: number;
    comparePriceMinor?: number | null;
    applicableShiftIds?: string[];
    shiftSelectionMode?: string;
  }>;
  readonly shifts: ReadonlyArray<{ id: string; name: string }>;
  readonly availableSeats: ReadonlyArray<{ id: string; seatCode: string; status: string; zoneLabel?: string | null }>;
  readonly seats: ReadonlyArray<{ id: string; seatCode: string; status: string; zoneLabel?: string | null }>;
  readonly availableLockers?: ReadonlyArray<{ id: string; lockerCode: string; keyNumber?: string | null; status: string }>;
}

export interface ManagerGroupMemberWriteItem {
  readonly fullName: string;
  readonly phone: string;
  readonly email?: string;
  readonly planId?: string;
  readonly shiftId: string;
  readonly seatId: string;
  readonly lockerId?: string;
  readonly gender?: string;
  readonly dob?: string;
  readonly department?: string;
  readonly address?: string;
  readonly bloodGroup?: string;
  readonly guardianName?: string;
  readonly parentPhone?: string;
  readonly paymentMode?: ManagerGroupPaymentMode;
}

export interface ManagerGroupCreateInput {
  readonly branchId: string;
  readonly groupName: string;
  readonly organizationName: string | null;
  readonly coordinatorName: string;
  readonly coordinatorPhone: string;
  readonly planId: string;
  readonly discountMinor: number;
  readonly dueFeeMinor?: number;
  readonly amountPaidMinor: number;
  readonly paymentMode: ManagerGroupPaymentMode;
  readonly businessDate: string;
  readonly members: ReadonlyArray<ManagerGroupMemberWriteItem>;
}
