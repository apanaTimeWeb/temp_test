// RESPONSIBILITY: Pure mapper for admin_shifts (Rule 89).
// FLOW: AdminShiftsManagementReadRepository | AdminShiftsManagementWriteRepository -> AdminShiftsManagementMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type { AdminShiftsManagementDomain } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-domain/admin-shifts-management.domain.js';

export interface AdminShiftDbRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly branch_name?: string | null;
  readonly name: string;
  readonly start_time: string;
  readonly end_time: string;
  readonly monthly_fee_minor: string;
  readonly currency: string;
  readonly capacity: number;
  readonly occupancy?: number;
  readonly status: string;
  readonly created_at: Date | string;
}

@Injectable()
export class AdminShiftsManagementMapper {
  toDomain(row: AdminShiftDbRow): AdminShiftsManagementDomain {
    return {
      id: row.id,
      libraryId: row.library_id,
      branchId: row.branch_id,
      ...(row.branch_name !== undefined ? { branchName: row.branch_name } : {}),
      name: row.name,
      startTime: row.start_time,
      endTime: row.end_time,
      monthlyFeeMinor: String(row.monthly_fee_minor),
      currency: row.currency,
      capacity: Number(row.capacity),
      occupancy: Number(row.occupancy ?? 0),
      status: row.status,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    };
  }
}
