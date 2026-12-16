// RESPONSIBILITY: Parameterized SQL repository for staff attendance, roster slots & leave requests.
// FLOW: AdminStaffAttendanceService -> AdminStaffAttendanceRepository -> PostgreSQL (admin_staff_roster_slots, admin_staff_leave_requests, admin_staff)

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminStaffAttendanceConflictException,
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
      actorId?: string;
    },
  ): Promise<AdminStaffRosterSlotDomain> {
    await this.assertBranchAndStaff(manager, input.libraryId, input.branchId, input.staffId);
    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_staff_roster_slots (
        library_id, branch_id, staff_id, shift_type, timing, days_active
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6::jsonb)
      RETURNING *`,
      [input.libraryId, input.branchId, input.staffId, input.shiftType, input.timing, JSON.stringify(input.daysActive)],
    )) as AdminStaffRosterSqlRow[];
    const created = mapRosterRow(rows[0]!);
    await this.insertAuditLog(manager, {
      libraryId: input.libraryId,
      actorId: input.actorId,
      operation: 'STAFF_ROSTER_CREATED',
      resourceType: 'STAFF_ROSTER_SLOT',
      resourceId: created.id,
      reason: `${input.shiftType} (${input.timing})`,
    });
    return created;
  }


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
      whereSql += ` AND l.status = $${params.length}`;
    }

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.admin_staff_leave_requests l${whereSql}`,
      params,
    )) as Array<{ total: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const limitIdx = params.length + 1;
    const offsetIdx = params.length + 2;
    const rows = (await manager.query(
      `SELECT l.*, s.name AS staff_name, s.role_label AS staff_role, b.name AS branch_name
         FROM public.admin_staff_leave_requests l
         LEFT JOIN public.admin_staff s ON s.id = l.staff_id AND s.library_id = l.library_id AND s.deleted_at IS NULL
         LEFT JOIN public.branches b ON b.id = l.branch_id AND b.library_id = l.library_id AND b.deleted_at IS NULL
        ${whereSql}
        ORDER BY l.created_at DESC
        LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      [...params, limit, offset],
    )) as AdminStaffLeaveSqlRow[];
    return { items: rows.map(mapLeaveRow), total };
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
      actorId?: string;
    },
  ): Promise<AdminStaffLeaveRequestDomain> {
    await this.assertBranchAndStaff(manager, input.libraryId, input.branchId, input.staffId);
    const rows = extractReturningRows(await manager.query(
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
    const created = mapLeaveRow(rows[0]!);
    await this.insertAuditLog(manager, {
      libraryId: input.libraryId,
      actorId: input.actorId,
      operation: 'STAFF_LEAVE_CREATED',
      resourceType: 'STAFF_LEAVE_REQUEST',
      resourceId: created.id,
      reason: `${input.leaveType} (${input.fromDate}..${input.toDate})`,
    });
    return created;
  }


  async decideLeaveRequest(
    manager: EntityManager,
    libraryId: string,
    id: string,
    status: 'APPROVED' | 'REJECTED',
    branchId?: string,
    actorId?: string,
  ): Promise<AdminStaffLeaveRequestDomain> {
    const existingRows = (await manager.query(
      `SELECT status FROM public.admin_staff_leave_requests
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, id, branchId ?? null],
    )) as Array<{ status: string }>;
    if (existingRows.length === 0) throw new AdminStaffAttendanceNotFoundException();
    if (existingRows[0]!.status !== 'PENDING') {
      throw new AdminStaffAttendanceConflictException(`Leave request is already ${existingRows[0]!.status}`);
    }

    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_staff_leave_requests
          SET status = $3, updated_at = NOW(), revision = revision + 1
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($4::uuid IS NULL OR branch_id = $4::uuid) AND status = 'PENDING' AND deleted_at IS NULL
        RETURNING *`,
      [libraryId, id, status, branchId ?? null],
    )) as AdminStaffLeaveSqlRow[];
    if (rows.length === 0) throw new AdminStaffAttendanceConflictException();
    const decided = mapLeaveRow(rows[0]!);
    await this.insertAuditLog(manager, {
      libraryId,
      actorId,
      operation: `STAFF_LEAVE_${status}`,
      resourceType: 'STAFF_LEAVE_REQUEST',
      resourceId: decided.id,
      reason: `Leave ${decided.id} marked ${status}`,
    });
    return decided;
  }
}
