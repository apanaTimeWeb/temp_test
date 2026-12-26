// RESPONSIBILITY: Internal TypeScript contracts for lockers actor scope, filters, SQL rows, and writes.
// FLOW: controllers | services | repositories | mappers -> manager-lockers-management.types.ts

import type { ManagerLockerLiveStatus } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-constants/manager-lockers-management.constants.js';

export interface ManagerLockerActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}

export interface ManagerLockerListFilters {
  readonly branchId?: string;
  readonly status?: ManagerLockerLiveStatus;
  readonly page?: number;
  readonly limit?: number;
}

export interface ManagerLockerSqlRow {
  readonly uuid: string;
  readonly branch_id: string;
  readonly locker_code: string;
  readonly status: string;
  readonly student_name: string | null;
  readonly smart_id: string | null;
  readonly seat_number: string | null;
  readonly key_number: string | null;
  readonly allotted_date: string | null;
  readonly expiry_date: string | null;
  readonly lost_key_reported: boolean;
  readonly lost_key_fine_minor_text: string;
  readonly held_deposit_minor_text?: string | null;
}

export interface ManagerLockerMemberOption {
  readonly id: string;
  readonly smartId: string | null;
  readonly name: string;
  readonly exam: string;
  readonly plan: string;
  readonly lockerId: string | null;
}

export interface ManagerLockerCreateInput {
  readonly lockerCode: string;
  readonly branchId?: string;
  readonly keyNumber?: string;
  readonly status: 'FREE' | 'MAINTENANCE';
}

export interface ManagerLockerPolicy {
  readonly id: string;
  readonly branchId: string | null;
  readonly source: 'branch' | 'library' | 'pricing_rules';
  readonly monthlyRentMinor: number;
  readonly securityDepositMinor: number;
  readonly lostKeyFeeMinor: number;
  readonly lateFeePerDayMinor: number;
  readonly currency: string;
}

export interface ManagerLockerAllotInput {
  readonly memberId: string;
  readonly keyNumber?: string;
  readonly expiryDate: string | null;
  readonly businessDate: string;
}

export interface ManagerLockerLostKeyInput {
  readonly fineMinor: number;
  readonly deductFromDeposit: boolean;
  readonly vacateNow: boolean;
  readonly notes?: string;
  readonly businessDate: string;
}
