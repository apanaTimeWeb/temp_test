// RESPONSIBILITY: Concern-split parameterized SQL read helpers for manager staff roster, attendance, and leave queries (Rule 75).
// FLOW: ManagerAttendanceStaffRepository -> manager-attendance-staff-read.helper.ts -> PostgreSQL

import type {
  ManagerStaffAttendanceRecord,
  ManagerStaffAttendanceStatus,
  ManagerStaffLeaveRecord,
  ManagerStaffPagedResult,
  ManagerStaffRosterItem,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-constants/manager-attendance-staff.constants.js';
import type { EntityManager } from 'typeorm';

export function toStaffDateOnly(v: Date | string): string {
  return v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10);
}

export async function queryBranchBelongsToLibrary(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT 1 AS ok FROM public.branches
      WHERE id = $2::uuid AND library_id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
    [libraryId, branchId],
  )) as Array<{ ok?: number }>;
  return rows.length > 0;
}

export async function queryDefaultLibraryBranchId(
  manager: EntityManager,
  libraryId: string,
): Promise<string | null> {
  const settingsRows = (await manager.query(
    `SELECT branch_id::text AS "branchId" FROM public.admin_branch_settings
      WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`,
    [libraryId],
  )) as Array<{ branchId?: string }>;
  if (settingsRows[0]?.branchId) return settingsRows[0].branchId;
  const branchRows = (await manager.query(
    `SELECT id::text AS "branchId" FROM public.branches
      WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`,
    [libraryId],
  )) as Array<{ branchId?: string }>;
  return branchRows[0]?.branchId ?? null;
}

async function loadRosterSlotMap(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  staffIds: string[],
): Promise<Map<string, { shiftType: string; shiftTiming: string; daysActive: string[] }>> {
  const map = new Map<string, { shiftType: string; shiftTiming: string; daysActive: string[] }>();
  if (staffIds.length === 0) return map;
  const reg = (await manager.query(`SELECT to_regclass('public.admin_staff_roster_slots')::text AS reg`)) as Array<{ reg?: string | null }>;
  if (!reg[0]?.reg) return map;
  const slots = (await manager.query(
    `SELECT DISTINCT ON (staff_id) staff_id::text AS staff_id, shift_type, timing, days_active
       FROM public.admin_staff_roster_slots
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND staff_id = ANY($3::uuid[]) AND deleted_at IS NULL
      ORDER BY staff_id, updated_at DESC NULLS LAST`,
    [libraryId, branchId, staffIds],
  )) as Array<{ staff_id: string; shift_type: string; timing: string; days_active: unknown }>;
  for (const s of slots) {
    map.set(s.staff_id, {
      shiftType: s.shift_type,
      shiftTiming: s.timing,
      daysActive: Array.isArray(s.days_active) ? s.days_active.map(String) : [],
    });
  }
  return map;
}

export async function queryActiveStaffRoster(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  page: number,
  limit: number,
): Promise<ManagerStaffPagedResult<ManagerStaffRosterItem>> {
  const offset = (page - 1) * limit;
  const countRows = (await manager.query(
    `SELECT COUNT(*)::int AS total FROM public.admin_staff
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND status::text = 'ACTIVE' AND deleted_at IS NULL`,
    [libraryId, branchId],
  )) as Array<{ total?: number }>;
  const rows = (await manager.query(
    `SELECT id::text AS id, staff_code, name, role_label, status::text AS status
       FROM public.admin_staff
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND status::text = 'ACTIVE' AND deleted_at IS NULL
      ORDER BY name ASC, id ASC LIMIT $3::int OFFSET $4::int`,
    [libraryId, branchId, limit, offset],
  )) as Array<{ id: string; staff_code: string | null; name: string; role_label: string; status: string }>;
  const slotMap = await loadRosterSlotMap(manager, libraryId, branchId, rows.map((r) => r.id));
  return {
    items: rows.map((r) => {
      const slot = slotMap.get(r.id);
      return {
        id: r.id, staffCode: r.staff_code, name: r.name, roleLabel: r.role_label, status: r.status,
        ...(slot ? { shiftType: slot.shiftType, shiftTiming: slot.shiftTiming, daysActive: slot.daysActive } : {}),
      };
    }),
    total: Number(countRows[0]?.total ?? 0), page, limit,
  };
}

export async function queryStaffAttendanceByDate(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  date: string,
  page: number,
  limit: number,
): Promise<ManagerStaffPagedResult<ManagerStaffAttendanceRecord>> {
  const offset = (page - 1) * limit;
  const countRows = (await manager.query(
    `SELECT COUNT(*)::int AS total FROM public.admin_staff_attendance a
      WHERE a.library_id = $1::uuid AND a.branch_id = $2::uuid AND a.attendance_date = $3::date AND a.deleted_at IS NULL`,
    [libraryId, branchId, date],
  )) as Array<{ total?: number }>;
  const rows = (await manager.query(
    `SELECT a.id::text AS id, a.staff_id::text AS staff_id, COALESCE(s.name, 'Deleted staff') AS staff_name,
            a.attendance_date::text AS attendance_date, a.status::text AS status,
            a.check_in_at::text AS check_in_at, a.check_out_at::text AS check_out_at,
            a.total_hours::text AS total_hours, a.shift_name, a.regularization_note
       FROM public.admin_staff_attendance a
       LEFT JOIN public.admin_staff s ON s.id = a.staff_id AND s.library_id = a.library_id
      WHERE a.library_id = $1::uuid AND a.branch_id = $2::uuid AND a.attendance_date = $3::date AND a.deleted_at IS NULL
      ORDER BY COALESCE(s.name, 'Deleted staff') ASC, a.id ASC LIMIT $4::int OFFSET $5::int`,
    [libraryId, branchId, date, limit, offset],
  )) as Array<{ id: string; staff_id: string; staff_name: string; attendance_date: Date | string; status: ManagerStaffAttendanceStatus; check_in_at: string | null; check_out_at: string | null; total_hours: string; shift_name: string | null; regularization_note: string | null }>;
  return {
    items: rows.map((r) => ({
      id: r.id, staffId: r.staff_id, staffName: r.staff_name, attendanceDate: toStaffDateOnly(r.attendance_date),
      status: r.status, checkInAt: r.check_in_at, checkOutAt: r.check_out_at,
      totalHours: String(r.total_hours ?? '0'), shiftName: r.shift_name, note: r.regularization_note,
    })),
    total: Number(countRows[0]?.total ?? 0), page, limit,
  };
}

export async function queryStaffLeaves(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  page: number,
  limit: number,
): Promise<ManagerStaffPagedResult<ManagerStaffLeaveRecord>> {
  const offset = (page - 1) * limit;
  const countRows = (await manager.query(
    `SELECT COUNT(*)::int AS total FROM public.admin_staff_leave_requests l
      WHERE l.library_id = $1::uuid AND l.branch_id = $2::uuid AND l.deleted_at IS NULL`,
    [libraryId, branchId],
  )) as Array<{ total?: number }>;
  const rows = (await manager.query(
    `SELECT l.id::text AS id, l.staff_id::text AS staff_id, COALESCE(s.name, 'Deleted staff') AS staff_name,
            l.from_date::text AS from_date, l.to_date::text AS to_date, l.leave_type::text AS leave_type,
            l.days_count, l.reason, l.status::text AS status
       FROM public.admin_staff_leave_requests l
       LEFT JOIN public.admin_staff s ON s.id = l.staff_id AND s.library_id = l.library_id
      WHERE l.library_id = $1::uuid AND l.branch_id = $2::uuid AND l.deleted_at IS NULL
      ORDER BY l.created_at DESC, l.id DESC LIMIT $3::int OFFSET $4::int`,
    [libraryId, branchId, limit, offset],
  )) as Array<{ id: string; staff_id: string; staff_name: string; from_date: Date | string; to_date: Date | string; leave_type: string; days_count: number; reason: string; status: string }>;
  return {
    items: rows.map((r) => ({
      id: r.id, staffId: r.staff_id, staffName: r.staff_name, fromDate: toStaffDateOnly(r.from_date),
      toDate: toStaffDateOnly(r.to_date), leaveType: r.leave_type, daysCount: Number(r.days_count), reason: r.reason, status: r.status,
    })),
    total: Number(countRows[0]?.total ?? 0), page, limit,
  };
}
