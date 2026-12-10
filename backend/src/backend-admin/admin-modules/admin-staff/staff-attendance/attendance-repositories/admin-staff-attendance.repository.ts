// RESPONSIBILITY: Parameterized SQL repository for staff attendance, roster slots & leave requests.
// FLOW: AdminStaffAttendanceService -> AdminStaffAttendanceRepository -> PostgreSQL (admin_staff_roster_slots, admin_staff_leave_requests, admin_staff)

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
import { AdminStaffAttendanceRepositoryBase } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-repositories/admin-staff-attendance-base.repository.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminStaffAttendanceRecordDomain,
  AdminStaffAttendanceStatus,
  AdminStaffLeaveRequestDomain,
  AdminStaffLeaveType,
  AdminStaffRosterSlotDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-domain/admin-staff-attendance.domain.js';

/**
 * [Scope: TENANT_DB] admin-staff-attendance.repository implementation.
 */
@Injectable()
export class AdminStaffAttendanceRepository extends AdminStaffAttendanceRepositoryBase {

  async createRosterSlot(
    manager: EntityManager,
    input: {
      libraryId: string;
      branchId: string;
      staffId: string;
      shiftType: string;
      timing: string;
      daysActive: string[];
    },
  ): Promise<AdminStaffRosterSlotDomain> {
    await this.assertBranchAndStaff(manager, input.libraryId, input.branchId, input.staffId);
    const rows = (await manager.query(
      `INSERT INTO public.admin_staff_roster_slots (
        library_id, branch_id, staff_id, shift_type, timing, days_active
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6::jsonb)
      RETURNING *`,
      [input.libraryId, input.branchId, input.staffId, input.shiftType, input.timing, JSON.stringify(input.daysActive)],
    )) as AdminStaffRosterSqlRow[];
    return mapRosterRow(rows[0]!);
  }


  async listLeaves(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    status?: string,
  ): Promise<AdminStaffLeaveRequestDomain[]> {
    const params: unknown[] = [libraryId];
    let sql = `
      SELECT l.*, s.name AS staff_name
        FROM public.admin_staff_leave_requests l
        LEFT JOIN public.admin_staff s ON s.id = l.staff_id AND s.library_id = l.library_id AND s.deleted_at IS NULL
       WHERE l.library_id = $1::uuid AND l.deleted_at IS NULL
    `;
    if (branchId) {
      params.push(branchId);
      sql += ` AND l.branch_id = $${params.length}::uuid`;
    }
    if (status) {
      params.push(status);
      sql += ` AND l.status = $${params.length}`;
    }
    sql += ` ORDER BY l.created_at DESC`;

    const rows = (await manager.query(sql, params)) as AdminStaffLeaveSqlRow[];
    return rows.map(mapLeaveRow);
  }


  async createLeaveRequest(
    manager: EntityManager,
    input: {
      libraryId: string;
      branchId: string;
      staffId: string;
      fromDate: string;
      toDate: string;
      leaveType: AdminStaffLeaveType;
      daysCount: number;
      reason: string;
    },
  ): Promise<AdminStaffLeaveRequestDomain> {
    await this.assertBranchAndStaff(manager, input.libraryId, input.branchId, input.staffId);
    const rows = (await manager.query(
      `INSERT INTO public.admin_staff_leave_requests (
        library_id, branch_id, staff_id, from_date, to_date, leave_type, days_count, reason, status
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::date, $5::date, $6, $7, $8, 'PENDING')
      RETURNING *`,
      [
        input.libraryId,
        input.branchId,
        input.staffId,
        input.fromDate,
        input.toDate,
        input.leaveType,
        input.daysCount,
        input.reason,
      ],
    )) as AdminStaffLeaveSqlRow[];
    return mapLeaveRow(rows[0]!);
  }


  async decideLeaveRequest(
    manager: EntityManager,
    libraryId: string,
    id: string,
    status: 'APPROVED' | 'REJECTED',
    branchId?: string,
  ): Promise<AdminStaffLeaveRequestDomain> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_staff_leave_requests
          SET status = $3, updated_at = NOW(), revision = revision + 1
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($4::uuid IS NULL OR branch_id = $4::uuid) AND deleted_at IS NULL
        RETURNING *`,
      [libraryId, id, status, branchId ?? null],
    )) as AdminStaffLeaveSqlRow[];
    if (rows.length === 0) throw new AdminStaffAttendanceNotFoundException();
    return mapLeaveRow(rows[0]!);
  }
}
