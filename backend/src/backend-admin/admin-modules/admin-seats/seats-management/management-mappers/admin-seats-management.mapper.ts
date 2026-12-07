// RESPONSIBILITY: Pure mapper for admin_seats (Rule 89).
import { Injectable } from '@nestjs/common';
import type { AdminSeatsManagementDomain } from '../management-domain/admin-seats-management.domain.ts';

export interface AdminSeatDbRow {
  readonly id: string;
  readonly gym_id: string;
  readonly branch_id: string;
  readonly seat_code: string;
  readonly floor_label: string;
  readonly seat_type: string;
  readonly status: string;
  readonly last_maintenance_date: string | null;
  readonly created_at: Date | string;
}

@Injectable()
export class AdminSeatsManagementMapper {
  toDomain(row: AdminSeatDbRow): AdminSeatsManagementDomain {
    return {
      id: row.id,
      gymId: row.gym_id,
      branchId: row.branch_id,
      seatCode: row.seat_code,
      floorLabel: row.floor_label,
      seatType: row.seat_type,
      status: row.status,
      lastMaintenanceDate: row.last_maintenance_date,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    };
  }
}
