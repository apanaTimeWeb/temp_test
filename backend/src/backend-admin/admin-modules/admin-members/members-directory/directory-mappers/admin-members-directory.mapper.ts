// RESPONSIBILITY: Pure mapper for admin_members (Rule 89).
// FLOW: AdminMembersDirectoryRepository | AdminMembersDirectoryRepositoryBase -> AdminMembersDirectoryMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type { AdminMembersDirectoryDomain } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-domain/admin-members-directory.domain.js';

export interface AdminMemberDbRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly branch_name?: string | null;
  readonly master_user_id: string | null;
  readonly member_code: string | null;
  readonly name: string;
  readonly email: string;
  readonly phone: string;
  readonly plan_id: string | null;
  readonly plan_name?: string | null;
  readonly shift_id: string | null;
  readonly shift_name?: string | null;
  readonly seat_id: string | null;
  readonly seat_number?: string | null;
  readonly locker_id: string | null;
  readonly locker_number?: string | null;
  readonly enquiry_id: string | null;
  readonly category: string | null;
  readonly department: string | null;
  readonly status: string;
  readonly fee_status: string;
  readonly join_date: string;
  readonly expiry_date: string;
  readonly total_paid_minor: string;
  readonly due_fee_minor: string;
  readonly currency: string;
  readonly consecutive_absent_days: number;
  readonly documents?: Array<Record<string, string>> | null;
  readonly created_at: Date | string;
}

@Injectable()
export class AdminMembersDirectoryMapper {
  toDomain(row: AdminMemberDbRow): AdminMembersDirectoryDomain {
    return {
      id: row.id,
      libraryId: row.library_id,
      branchId: row.branch_id,
      ...(row.branch_name ? { branchName: row.branch_name } : {}),
      masterUserId: row.master_user_id,
      memberCode: row.member_code,
      name: row.name,
      email: row.email,
      phone: row.phone,
      planId: row.plan_id,
      ...(row.plan_name ? { planName: row.plan_name } : {}),
      shiftId: row.shift_id,
      ...(row.shift_name ? { shiftName: row.shift_name } : {}),
      seatId: row.seat_id,
      ...(row.seat_number ? { seatNumber: row.seat_number } : {}),
      lockerId: row.locker_id,
      ...(row.locker_number ? { lockerNumber: row.locker_number } : {}),
      enquiryId: row.enquiry_id,
      category: row.category,
      department: row.department,
      status: row.status,
      feeStatus: row.fee_status,
      joinDate: row.join_date,
      expiryDate: row.expiry_date,
      totalPaidMinor: String(row.total_paid_minor),
      dueFeeMinor: String(row.due_fee_minor),
      currency: row.currency,
      consecutiveAbsentDays: Number(row.consecutive_absent_days ?? 0),
      ...(Array.isArray(row.documents) ? { documents: row.documents } : {}),
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    };
  }
}
