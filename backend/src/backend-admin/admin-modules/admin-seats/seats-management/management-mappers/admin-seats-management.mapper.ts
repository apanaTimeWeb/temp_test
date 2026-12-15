// RESPONSIBILITY: Pure mapper for admin_seats (Rule 89).
// FLOW: AdminSeatsManagementReadRepository | AdminSeatsManagementWriteRepository -> AdminSeatsManagementMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type { AdminSeatsManagementDomain } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-domain/admin-seats-management.domain.js';

export interface AdminSeatDbRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly branch_name?: string | null;
  readonly seat_code: string;
  readonly zone_label: string | null;
  readonly shift_id: string | null;
  readonly status: string;
  readonly assigned_to?: string | null;
  readonly maintenance_note: string | null;
  readonly last_maintenance_date: string | null;
  readonly created_at: Date | string;
}

@Injectable()
export class AdminSeatsManagementMapper {
  toDomain(row: AdminSeatDbRow): AdminSeatsManagementDomain {
    return {
      id: row.id,
      libraryId: row.library_id,
      branchId: row.branch_id,
      ...(row.branch_name !== undefined ? { branchName: row.branch_name ?? null } : {}),
      seatCode: row.seat_code,
      zoneLabel: row.zone_label,
      shiftId: row.shift_id,
      status: row.status,
      ...(row.assigned_to !== undefined ? { assignedTo: row.assigned_to ?? null } : {}),
      maintenanceNote: row.maintenance_note,
      lastMaintenanceDate: row.last_maintenance_date,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    };
  }
}
