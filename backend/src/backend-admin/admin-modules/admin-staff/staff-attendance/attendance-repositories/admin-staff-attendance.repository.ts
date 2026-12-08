// RESPONSIBILITY: Parameterized SQL repository for staff attendance, roster slots & leave requests.
import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type {
  AdminStaffAttendanceRecordDomain,
  AdminStaffAttendanceStatus,
  AdminStaffLeaveRequestDomain,
  AdminStaffLeaveType,
  AdminStaffRosterSlotDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-domain/admin-staff-attendance.domain.js';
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

@Injectable()
export class AdminStaffAttendanceRepository {
  private async assertBranchAndStaff(manager: EntityManager, gymId: string, branchId: string, staffId: string): Promise<void> {
    const rows = (await manager.query(
      `SELECT id FROM public.admin_staff WHERE id = $1::uuid AND gym_id = $2::uuid AND branch_id = $3::uuid AND deleted_at IS NULL`,
      [staffId, gymId, branchId],
    )) as Array<{ id: string }>;
    if (rows.length === 0) {
      throw new AdminStaffAttendanceValidationException('Referenced staffId does not belong to branchId/gymId');
    }
  }

  async listAttendance(
    manager: EntityManager,
    gymId: string,
    branchId?: string,
    staffId?: string,
    attendanceDate?: string,
    status?: string,
  ): Promise<AdminStaffAttendanceRecordDomain[]> {
    const params: unknown[] = [gymId];
    let sql = `
      SELECT a.*, s.name AS staff_name
        FROM public.admin_staff_attendance a
        LEFT JOIN public.admin_staff s ON s.id = a.staff_id AND s.deleted_at IS NULL
       WHERE a.gym_id = $1::uuid AND a.deleted_at IS NULL
    `;
    if (branchId) {
      params.push(branchId);
      sql += ` AND a.branch_id = $${params.length}::uuid`;
    }
    if (staffId) {
      params.push(staffId);
      sql += ` AND a.staff_id = $${params.length}::uuid`;
    }
    if (attendanceDate) {
      params.push(attendanceDate);
      sql += ` AND a.attendance_date = $${params.length}::date`;
    }
    if (status) {
      params.push(status);
      sql += ` AND a.status = $${params.length}`;
    }
    sql += ` ORDER BY a.attendance_date DESC, a.created_at DESC`;

    const rows = (await manager.query(sql, params)) as AdminStaffAttendanceSqlRow[];
    return rows.map(mapAttendanceRow);
  }

  async upsertAttendance(
    manager: EntityManager,
    input: {
      gymId: string;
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
    },
  ): Promise<AdminStaffAttendanceRecordDomain> {
    await this.assertBranchAndStaff(manager, input.gymId, input.branchId, input.staffId);

    const rows = (await manager.query(
      `INSERT INTO public.admin_staff_attendance (
        gym_id, branch_id, staff_id, attendance_date, shift_name, shift_type,
        shift_timing, total_hours, status, check_in_at, check_out_at, regularization_note
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4::date, $5, $6,
        $7, $8::numeric, $9, $10::timestamptz, $11::timestamptz, $12
      )
      ON CONFLICT (gym_id, staff_id, attendance_date)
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
        input.gymId,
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
    return mapAttendanceRow(rows[0]!);
  }

  async listRoster(manager: EntityManager, gymId: string, branchId?: string): Promise<AdminStaffRosterSlotDomain[]> {
    const params: unknown[] = [gymId];
    let sql = `
      SELECT r.*, s.name AS staff_name
        FROM public.admin_staff_roster_slots r
        LEFT JOIN public.admin_staff s ON s.id = r.staff_id AND s.deleted_at IS NULL
       WHERE r.gym_id = $1::uuid AND r.deleted_at IS NULL
    `;
    if (branchId) {
      params.push(branchId);
      sql += ` AND r.branch_id = $${params.length}::uuid`;
    }
    sql += ` ORDER BY r.created_at DESC`;

    const rows = (await manager.query(sql, params)) as AdminStaffRosterSqlRow[];
    return rows.map(mapRosterRow);
  }

  async createRosterSlot(
    manager: EntityManager,
    input: {
      gymId: string;
      branchId: string;
      staffId: string;
      shiftType: string;
      timing: string;
      daysActive: string[];
    },
  ): Promise<AdminStaffRosterSlotDomain> {
    await this.assertBranchAndStaff(manager, input.gymId, input.branchId, input.staffId);
    const rows = (await manager.query(
      `INSERT INTO public.admin_staff_roster_slots (
        gym_id, branch_id, staff_id, shift_type, timing, days_active
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6::jsonb)
      RETURNING *`,
      [input.gymId, input.branchId, input.staffId, input.shiftType, input.timing, JSON.stringify(input.daysActive)],
    )) as AdminStaffRosterSqlRow[];
    return mapRosterRow(rows[0]!);
  }

  async listLeaves(
    manager: EntityManager,
    gymId: string,
    branchId?: string,
    status?: string,
  ): Promise<AdminStaffLeaveRequestDomain[]> {
    const params: unknown[] = [gymId];
    let sql = `
      SELECT l.*, s.name AS staff_name
        FROM public.admin_staff_leave_requests l
        LEFT JOIN public.admin_staff s ON s.id = l.staff_id AND s.deleted_at IS NULL
       WHERE l.gym_id = $1::uuid AND l.deleted_at IS NULL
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
      gymId: string;
      branchId: string;
      staffId: string;
      fromDate: string;
      toDate: string;
      leaveType: AdminStaffLeaveType;
      daysCount: number;
      reason: string;
    },
  ): Promise<AdminStaffLeaveRequestDomain> {
    await this.assertBranchAndStaff(manager, input.gymId, input.branchId, input.staffId);
    const rows = (await manager.query(
      `INSERT INTO public.admin_staff_leave_requests (
        gym_id, branch_id, staff_id, from_date, to_date, leave_type, days_count, reason, status
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::date, $5::date, $6, $7, $8, 'PENDING')
      RETURNING *`,
      [
        input.gymId,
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
    gymId: string,
    id: string,
    status: 'APPROVED' | 'REJECTED',
  ): Promise<AdminStaffLeaveRequestDomain> {
    const rows = (await manager.query(
      `UPDATE public.admin_staff_leave_requests
          SET status = $3, updated_at = NOW(), revision = revision + 1
        WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        RETURNING *`,
      [gymId, id, status],
    )) as AdminStaffLeaveSqlRow[];
    if (rows.length === 0) throw new AdminStaffAttendanceNotFoundException();
    return mapLeaveRow(rows[0]!);
  }
}
