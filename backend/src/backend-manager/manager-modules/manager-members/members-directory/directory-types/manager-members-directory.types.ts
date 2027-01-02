// RESPONSIBILITY: Internal TypeScript contracts for directory actor scope, filters, SQL rows, and writes.
// FLOW: controllers | services | repositories | mappers -> manager-members-directory.types.ts

import type { ManagerMemberLiveStatus } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants.js';
import type { ManagerMembersDirectoryDocumentDomain } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-domain/manager-members-directory.domain.js';

export interface ManagerDirectoryActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}

export interface ManagerDirectoryListFilters {
  readonly branchId?: string;
  readonly status?: ManagerMemberLiveStatus;
  readonly search?: string;
  readonly plan?: string;
  readonly shift?: string;
  readonly gender?: string;
  readonly expiringWithinDays?: number;
  readonly joinDateFrom?: string;
  readonly joinDateTo?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface ManagerDirectorySqlRow {
  readonly id: string;
  readonly branch_id: string;
  readonly member_code: string | null;
  readonly name: string;
  readonly phone: string | null;
  readonly email: string | null;
  readonly category: string | null;
  readonly plan_name: string | null;
  readonly status: string;
  readonly join_date: string | null;
  readonly expiry_date: string | null;
  readonly seat_code: string | null;
  readonly shift_name: string | null;
  readonly shift_start_time?: string | null;
  readonly shift_end_time?: string | null;
  readonly additional_shift_ids?: string[] | null;
  readonly additional_shift_labels?: string | null;
  readonly locker_code: string | null;
  readonly address: string | null;
  readonly dob: string | null;
  readonly gender: string | null;
  readonly department: string | null;
  readonly college?: string | null;
  readonly preparation_for?: string | null;
  readonly remarks?: string | null;
  readonly floor?: string | null;
  readonly parent_phone: string | null;
  readonly parent_email: string | null;
  readonly referral_points: number | string;
  readonly referred_by_name: string | null;
  readonly fee_status?: string | null;
  readonly currency?: string | null;
  readonly due_fee_minor?: string | number | null;
  readonly held_deposit_minor?: string | number | null;
  readonly photo_storage_key?: string | null;
  readonly photo_mime?: string | null;
  readonly documents: ManagerMembersDirectoryDocumentDomain[] | null;
}

export interface ManagerDirectoryEditOptions {
  readonly plans: Array<{ id: string; name: string; priceMinor: number; durationDays: number }>;
  readonly shifts: Array<{ id: string; name: string; startTime?: string | null; endTime?: string | null }>;
  readonly availableSeats: Array<{ id: string; seatCode: string; occupiedShiftIds?: string[]; occupants?: Array<{ shiftId: string | null; shiftName: string; memberName: string }> }>;
  readonly availableLockers: Array<{ id: string; lockerCode: string }>;
}

export interface ManagerDirectoryGraduateInput {
  readonly leftDate: string;
  readonly duration: string;
  readonly exam: string;
  readonly alumniStatus: 'CLEARED_EXAM' | 'EMPLOYED' | 'HIGHER_STUDIES' | 'OTHER';
  readonly designation: string | null;
  readonly testimonial: string | null;
  readonly releaseSeat: boolean;
  readonly depositStatus: 'HELD' | 'SETTLED' | 'REFUNDED' | 'NONE';
  readonly depositAmountMinor: number;
}
