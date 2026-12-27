// RESPONSIBILITY: Concern-split parameterized read queries for module-owned staff and shift dropdown options.
// FLOW: AdminStaffAttendanceService -> admin-staff-attendance-options.repository -> PostgreSQL (TENANT_DB)

import type { EntityManager } from 'typeorm';
import type {
  AdminStaffAttendanceShiftOptionDomain,
  AdminStaffAttendanceStaffOptionDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-domain/admin-staff-attendance.domain.js';

interface StaffOptionSqlRow {
  id: string;
  branch_id: string;
  name: string;
  staff_code: string | null;
  role_label: string | null;
}

interface ShiftOptionSqlRow {
  id: string;
  branch_id: string;
  name: string;
  start_time: string;
  end_time: string;
  active: boolean;
}

/** Lists active staff options scoped to tenant library and optional branch. */
export async function queryAttendanceStaffOptions(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
): Promise<AdminStaffAttendanceStaffOptionDomain[]> {
  const rows = (await manager.query(
    `SELECT s.id::text AS id, s.branch_id::text AS branch_id, s.name, s.staff_code, s.role_label
       FROM public.admin_staff s
      WHERE s.library_id = $1::uuid
        AND ($2::uuid IS NULL OR s.branch_id = $2::uuid)
        AND s.status::text = 'ACTIVE'
        AND s.deleted_at IS NULL
      ORDER BY s.name ASC, s.id ASC
      LIMIT 500`,
    [libraryId, branchId ?? null],
  )) as StaffOptionSqlRow[];
  return rows.map((row) => ({
    id: row.id,
    branchId: row.branch_id,
    name: row.name,
    staffCode: row.staff_code ?? null,
    roleLabel: row.role_label ?? null,
  }));
}

/** Lists active shift options from public.admin_shifts scoped to tenant library and optional branch. */
export async function queryAttendanceShiftOptions(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
): Promise<AdminStaffAttendanceShiftOptionDomain[]> {
  const rows = (await manager.query(
    `SELECT sh.id::text AS id, sh.branch_id::text AS branch_id, sh.name,
            sh.start_time, sh.end_time, sh.active
       FROM public.admin_shifts sh
      WHERE sh.library_id = $1::uuid
        AND ($2::uuid IS NULL OR sh.branch_id = $2::uuid)
        AND sh.active = true
        AND sh.deleted_at IS NULL
      ORDER BY sh.name ASC, sh.id ASC
      LIMIT 200`,
    [libraryId, branchId ?? null],
  )) as ShiftOptionSqlRow[];
  return rows.map((row) => {
    const startTime = String(row.start_time ?? '').trim();
    const endTime = String(row.end_time ?? '').trim();
    const timing = startTime && endTime ? `${startTime} - ${endTime}` : (startTime || endTime);
    return {
      id: row.id,
      branchId: row.branch_id,
      name: row.name,
      startTime,
      endTime,
      timing,
      active: Boolean(row.active),
    };
  });
}
