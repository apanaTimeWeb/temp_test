// RESPONSIBILITY: Pure mapper, local-getter date formatter, calendar date validator, and LIKE escaper for seats.
// FLOW: repositories -> admin-seats-management.mapper.ts -> domain output

import { Injectable } from '@nestjs/common';

import { SEAT_ISO_DATE_RE } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-constants/admin-seats-management.constants.js';

import type { AdminSeatsManagementDomain } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-domain/admin-seats-management.domain.js';
import type { AdminSeatDbRow } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-types/admin-seats-management.types.js';

export type { AdminSeatDbRow };

/** Formats a PostgreSQL DATE value (Date or ISO string) without UTC shift. */
export function formatSeatDateOnly(val: Date | string | null | undefined): string | null {
  if (!val) return null;
  if (val instanceof Date) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(val).slice(0, 10);
}

/** Validates strict YYYY-MM-DD calendar date (rejects e.g. 2026-02-29). */
export function isValidSeatCalendarDate(val: string): boolean {
  if (!SEAT_ISO_DATE_RE.test(val)) return false;
  const [y, m, d] = val.split('-').map((n) => Number.parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Escapes SQL LIKE wildcards (%, _, \) for ESCAPE '\' predicates. */
export function escapeSeatLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

export function mapSeatRow(row: AdminSeatDbRow): AdminSeatsManagementDomain {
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
    lastMaintenanceDate: formatSeatDateOnly(row.last_maintenance_date),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

@Injectable()
export class AdminSeatsManagementMapper {
  /** Maps an admin_seats SQL row to its pure domain model. */
  toDomain(row: AdminSeatDbRow): AdminSeatsManagementDomain {
    return mapSeatRow(row);
  }
}
