// RESPONSIBILITY: Parameterized SQL repository for staff attendance, roster slots & leave requests.
// FLOW: AdminStaffAttendanceRepository -> AdminStaffAttendanceRepositoryBase -> PostgreSQL (admin_staff, admin_staff_attendance, admin_staff_roster_slots)

import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminStaffAttendanceNotFoundException,
  AdminStaffAttendanceValidationException,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-exceptions/admin-staff-attendance.exceptions.js';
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
  AdminStaffAttendanceStatus,
  AdminStaffLeaveRequestDomain,
  AdminStaffLeaveType,
  AdminStaffRosterSlotDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-domain/admin-staff-attendance.domain.js';

/**
 * [Scope: TENANT_DB] admin-staff-attendance-base.repository implementation.
 */
export abstract class AdminStaffAttendanceRepositoryBase {
  protected async insertAuditLog(
    manager: EntityManager,
    entry: {
      libraryId: string;
      actorId?: string;
      operation: string;
      resourceType: string;
      resourceId: string;
      reason: string;
    },
  ): Promise<void> {
    await manager.query(
      `INSERT INTO public.audit_logs
        (id, actor_id, operation, occurred_at, outcome, resource_type, resource_id, request_id, reason, library_id)
       VALUES ($1::uuid, $2::uuid, $3, NOW(), 'SUCCESS', $4, $5, $6::uuid, $7, $8::uuid)`,
      [
        randomUUID(),
        entry.actorId ?? null,
        entry.operation,
        entry.resourceType,
        entry.resourceId,
        randomUUID(),
        entry.reason,
        entry.libraryId,
      ],
    );
  }

  protected async assertBranchAndStaff(manager: EntityManager, libraryId: string, branchId: string, staffId: string): Promise<void> {
    const rows = (await manager.query(
      `SELECT id FROM public.admin_staff WHERE id = $1::uuid AND library_id = $2::uuid AND branch_id = $3::uuid AND deleted_at IS NULL`,
      [staffId, libraryId, branchId],
    )) as Array<{ id: string }>;
    if (rows.length === 0) {
      throw new AdminStaffAttendanceValidationException('Referenced staffId does not belong to branchId/libraryId');
    }
  }


  async listAttendance(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    staffId?: string,
    attendanceDate?: string,
    status?: string,
    limit = 25,
    offset = 0,
  ): Promise<{ items: AdminStaffAttendanceRecordDomain[]; total: number }> {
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
      whereSql += ` AND a.status = $${params.length}`;
    }

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.admin_staff_attendance a${whereSql}`,
      params,
    )) as Array<{ total: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const limitIdx = params.length + 1;
    const offsetIdx = params.length + 2;
    const rows = (await manager.query(
      `SELECT a.*, s.name AS staff_name, s.role_label AS staff_role, b.name AS branch_name
         FROM public.admin_staff_attendance a
         LEFT JOIN public.admin_staff s ON s.id = a.staff_id AND s.library_id = a.library_id AND s.deleted_at IS NULL
         LEFT JOIN public.branches b ON b.id = a.branch_id AND b.library_id = a.library_id AND b.deleted_at IS NULL
        ${whereSql}
        ORDER BY a.attendance_date DESC, a.created_at DESC
        LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      [...params, limit, offset],
    )) as AdminStaffAttendanceSqlRow[];
    return { items: rows.map(mapAttendanceRow), total };
  }


  async upsertAttendance(
    manager: EntityManager,
    input: {
      libraryId: string;
      branchId: string;
      staffId: string;
      attendanceDate: string;
      status: AdminStaffAttendanceStatus;
      shiftName: string | null;
      shiftType: string | null;
      shiftTiming: string | null;
      totalHours: string;
      checkInAt: string | null;
      checkOutAt: string | null;
      regularizationNote: string | null;
      actorId?: string;
    },
  ): Promise<AdminStaffAttendanceRecordDomain> {
    await this.assertBranchAndStaff(manager, input.libraryId, input.branchId, input.staffId);

    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_staff_attendance (
        library_id, branch_id, staff_id, attendance_date, shift_name, shift_type,
        shift_timing, total_hours, status, check_in_at, check_out_at, regularization_note
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4::date, $5, $6,
        $7, $8::numeric, $9, $10::timestamptz, $11::timestamptz, $12
      )
      ON CONFLICT (library_id, staff_id, attendance_date)
      DO UPDATE SET
        status = EXCLUDED.status,
        shift_name = COALESCE(EXCLUDED.shift_name, public.admin_staff_attendance.shift_name),
        shift_type = COALESCE(EXCLUDED.shift_type, public.admin_staff_attendance.shift_type),
        shift_timing = COALESCE(EXCLUDED.shift_timing, public.admin_staff_attendance.shift_timing),
        total_hours = EXCLUDED.total_hours,
        check_in_at = COALESCE(EXCLUDED.check_in_at, public.admin_staff_attendance.check_in_at),
        check_out_at = COALESCE(EXCLUDED.check_out_at, public.admin_staff_attendance.check_out_at),
        regularization_note = COALESCE(EXCLUDED.regularization_note, public.admin_staff_attendance.regularization_note),
        deleted_at = NULL,
        updated_at = NOW(),
        revision = public.admin_staff_attendance.revision + 1
      RETURNING *`,
      [
        input.libraryId,
        input.branchId,
        input.staffId,
        input.attendanceDate,
        input.shiftName,
        input.shiftType,
        input.shiftTiming,
        input.totalHours,
        input.status,
        input.checkInAt,
        input.checkOutAt,
        input.regularizationNote,
      ],
    )) as AdminStaffAttendanceSqlRow[];
    const saved = mapAttendanceRow(rows[0]!);
    await this.insertAuditLog(manager, {
      libraryId: input.libraryId,
      actorId: input.actorId,
      operation: input.regularizationNote ? 'STAFF_ATTENDANCE_REGULARIZED' : 'STAFF_ATTENDANCE_MARKED',
      resourceType: 'STAFF_ATTENDANCE',
      resourceId: saved.id,
      reason: input.regularizationNote ?? `Status ${input.status} on ${input.attendanceDate}`,
    });
    return saved;
  }


  /**
   * @description Executes listRoster operation with bounded pagination.
   * @returns Promise resolving to the paginated roster slots.
   */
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
    const total = Number(countRows[0]?.total ?? 0);

    const limitIdx = params.length + 1;
    const offsetIdx = params.length + 2;
    const rows = (await manager.query(
      `SELECT r.*, s.name AS staff_name, s.role_label AS staff_role, b.name AS branch_name
         FROM public.admin_staff_roster_slots r
         LEFT JOIN public.admin_staff s ON s.id = r.staff_id AND s.library_id = r.library_id AND s.deleted_at IS NULL
         LEFT JOIN public.branches b ON b.id = r.branch_id AND b.library_id = r.library_id AND b.deleted_at IS NULL
        ${whereSql}
        ORDER BY r.created_at DESC
        LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      [...params, limit, offset],
    )) as AdminStaffRosterSqlRow[];
    return { items: rows.map(mapRosterRow), total };
  }
}
