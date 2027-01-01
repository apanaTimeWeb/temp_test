// RESPONSIBILITY: Concern-split read repository for staff attendance, roster slots, leave requests, and ownership checks.
// FLOW: AdminStaffAttendanceService -> AdminStaffAttendanceReadRepository -> PostgreSQL (TENANT_DB)

import { Injectable } from '@nestjs/common';

import {
  type AdminStaffAttendanceSqlRow,
  type AdminStaffLeaveSqlRow,
  type AdminStaffRosterSqlRow,
  mapAttendanceRow,
  mapLeaveRow,
  mapRosterRow,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-mappers/admin-staff-attendance.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminStaffAttendanceRecordDomain,
  AdminStaffLeaveRequestDomain,
  AdminStaffRosterSlotDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-domain/admin-staff-attendance.domain.js';

@Injectable()
export class AdminStaffAttendanceReadRepository {
  /** Checks that the referenced staff member belongs to the given tenant library and branch. */
  async staffBelongsToBranch(manager: EntityManager, libraryId: string, branchId: string, staffId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id FROM public.admin_staff
        WHERE id = $1::uuid AND library_id = $2::uuid AND branch_id = $3::uuid
          AND status::text = 'ACTIVE' AND deleted_at IS NULL`,
      [staffId, libraryId, branchId],
    )) as Array<{ id: string }>;
    return rows.length > 0;
  }

  /** Locks a leave request row FOR UPDATE scoped to tenant library and optional branch. */
  async findLeaveForUpdate(
    manager: EntityManager,
    libraryId: string,
    id: string,
    branchId?: string,
  ): Promise<{ id: string; branch_id: string; status: string } | null> {
    const rows = (await manager.query(
      `SELECT id, branch_id, status::text AS status
         FROM public.admin_staff_leave_requests
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, id, branchId ?? null],
    )) as Array<{ id: string; branch_id: string; status: string }>;
    return rows[0] ?? null;
  }

  /** Lists paginated staff attendance logs with deterministic ordering. */
  async listAttendance(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    staffId?: string,
    attendanceDate?: string,
    status?: string,
    limit = 25,
    offset = 0,
  ): Promise<{ items: AdminStaffAttendanceRecordDomain[]; total: number; activeStaffCount: number }> {
    const params: unknown[] = [libraryId];
    let whereSql = ` WHERE a.library_id = $1::uuid AND a.deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      whereSql += ` AND a.branch_id = $${params.length}::uuid`;
    }
    if (staffId) {
      params.push(staffId);
      whereSql += ` AND a.staff_id = $${params.length}::uuid`;
    }
    if (attendanceDate) {
      params.push(attendanceDate);
      whereSql += ` AND a.attendance_date = $${params.length}::date`;
    }
    if (status) {
      params.push(status);
      whereSql += ` AND a.status = $${params.length}::public.admin_staff_attendance_status_enum`;
    }
    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.admin_staff_attendance a${whereSql}`,
      params,
    )) as Array<{ total: number }>;
    const activeRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.admin_staff s
        WHERE s.library_id = $1::uuid AND ($2::uuid IS NULL OR s.branch_id = $2::uuid)
          AND s.status::text = 'ACTIVE' AND s.deleted_at IS NULL`,
      [libraryId, branchId ?? null],
    )) as Array<{ total: number }>;
    const rows = (await manager.query(
      `SELECT a.id, a.library_id, a.branch_id, a.staff_id, a.attendance_date::text AS attendance_date, a.shift_name, a.shift_type,
              a.shift_timing, a.total_hours, a.status::text AS status, a.check_in_at, a.check_out_at,
              a.regularization_note, a.created_at, a.updated_at,
              s.name AS staff_name, s.staff_code AS staff_code, s.role_label AS staff_role, b.name AS branch_name
         FROM public.admin_staff_attendance a
         LEFT JOIN public.admin_staff s ON s.id = a.staff_id AND s.library_id = a.library_id AND s.deleted_at IS NULL
         LEFT JOIN public.branches b ON b.id = a.branch_id AND b.library_id = a.library_id AND b.deleted_at IS NULL
        ${whereSql}
        ORDER BY a.attendance_date DESC, a.created_at DESC, a.id DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )) as AdminStaffAttendanceSqlRow[];
    return { items: rows.map(mapAttendanceRow), total: Number(countRows[0]?.total ?? 0), activeStaffCount: Number(activeRows[0]?.total ?? 0) };
  }

  /** Lists paginated weekly shift roster slots with deterministic ordering. */
  async listRoster(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    limit = 25,
    offset = 0,
  ): Promise<{ items: AdminStaffRosterSlotDomain[]; total: number }> {
    const params: unknown[] = [libraryId];
    let whereSql = ` WHERE r.library_id = $1::uuid AND r.deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      whereSql += ` AND r.branch_id = $${params.length}::uuid`;
    }
    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.admin_staff_roster_slots r${whereSql}`,
      params,
    )) as Array<{ total: number }>;
    const rows = (await manager.query(
      `SELECT r.id, r.library_id, r.branch_id, r.staff_id, r.shift_type, r.timing, r.days_active,
              r.created_at, r.updated_at, s.name AS staff_name, s.staff_code AS staff_code, s.role_label AS staff_role, b.name AS branch_name
         FROM public.admin_staff_roster_slots r
         LEFT JOIN public.admin_staff s ON s.id = r.staff_id AND s.library_id = r.library_id AND s.deleted_at IS NULL
         LEFT JOIN public.branches b ON b.id = r.branch_id AND b.library_id = r.library_id AND b.deleted_at IS NULL
        ${whereSql}
        ORDER BY r.created_at DESC, r.id DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )) as AdminStaffRosterSqlRow[];
    return { items: rows.map(mapRosterRow), total: Number(countRows[0]?.total ?? 0) };
  }

  /** Lists paginated staff leave requests with deterministic ordering. */
  async listLeaves(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    status?: string,
    limit = 25,
    offset = 0,
  ): Promise<{ items: AdminStaffLeaveRequestDomain[]; total: number }> {
    const params: unknown[] = [libraryId];
    let whereSql = ` WHERE l.library_id = $1::uuid AND l.deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      whereSql += ` AND l.branch_id = $${params.length}::uuid`;
    }
    if (status) {
      params.push(status);
      whereSql += ` AND l.status = $${params.length}::public.admin_staff_leave_requests_status_enum`;
    }
    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.admin_staff_leave_requests l${whereSql}`,
      params,
    )) as Array<{ total: number }>;
    const rows = (await manager.query(
      `SELECT l.id, l.library_id, l.branch_id, l.staff_id, l.from_date::text AS from_date, l.to_date::text AS to_date,
              l.leave_type::text AS leave_type, l.days_count, l.reason, l.status::text AS status,
              l.created_at, l.updated_at, s.name AS staff_name, s.staff_code AS staff_code, s.role_label AS staff_role, b.name AS branch_name
         FROM public.admin_staff_leave_requests l
         LEFT JOIN public.admin_staff s ON s.id = l.staff_id AND s.library_id = l.library_id AND s.deleted_at IS NULL
         LEFT JOIN public.branches b ON b.id = l.branch_id AND b.library_id = l.library_id AND b.deleted_at IS NULL
        ${whereSql}
        ORDER BY l.created_at DESC, l.id DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )) as AdminStaffLeaveSqlRow[];
    return { items: rows.map(mapLeaveRow), total: Number(countRows[0]?.total ?? 0) };
  }

  /** Fetches the prior active attendance snapshot for immutable audit oldValue trails. */
  async findAttendanceSnapshot(
    manager: EntityManager,
    libraryId: string,
    staffId: string,
    attendanceDate: string,
  ): Promise<{ status: string; total_hours: string | number | null; branch_id: string | null } | null> {
    const rows = (await manager.query(
      `SELECT status::text AS status, total_hours, branch_id::text AS branch_id
         FROM public.admin_staff_attendance
        WHERE library_id = $1::uuid AND staff_id = $2::uuid AND attendance_date = $3::date AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId, staffId, attendanceDate],
    )) as Array<{ status: string; total_hours: string | number | null; branch_id: string | null }>;
    return rows[0] ?? null;
  }
}
