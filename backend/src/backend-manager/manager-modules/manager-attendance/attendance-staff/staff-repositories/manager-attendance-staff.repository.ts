// RESPONSIBILITY: Scoped PostgreSQL repository delegating reads to read.helper and handling atomic punch/leave writes.
// FLOW: ManagerAttendanceStaffService -> ManagerAttendanceStaffRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';

import {
  MANAGER_ATTENDANCE_STAFF_EVENTS,
  type ManagerStaffAttendanceRecord,
  type ManagerStaffAttendanceStatus,
  type ManagerStaffLeaveRecord,
  type ManagerStaffPagedResult,
  type ManagerStaffRosterItem,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-constants/manager-attendance-staff.constants.js';
import {
  queryActiveStaffRoster,
  queryBranchBelongsToLibrary,
  queryDefaultLibraryBranchId,
  queryStaffAttendanceByDate,
  queryStaffLeaves,
  toStaffDateOnly,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-repositories/manager-attendance-staff-read.helper.js';
import {
  findOpenCheckInForCheckoutTx,
  recordStaffAuditAndOutboxTx,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-repositories/manager-attendance-staff-write.helper.js';

import type { EntityManager } from 'typeorm';

interface PunchDbRow {
  id: string;
  staff_id: string;
  attendance_date: Date | string;
  status: ManagerStaffAttendanceStatus;
  check_in_at: string | null;
  check_out_at: string | null;
  total_hours: string;
  shift_name: string | null;
  regularization_note: string | null;
}

function unwrapRows<T>(result: unknown): T[] {
  if (Array.isArray(result) && result.length === 2 && Array.isArray(result[0])) return result[0] as T[];
  return Array.isArray(result) ? (result as T[]) : [];
}

@Injectable()
export class ManagerAttendanceStaffRepository {
  branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    return queryBranchBelongsToLibrary(manager, libraryId, branchId);
  }

  resolveDefaultBranchId(manager: EntityManager, libraryId: string): Promise<string | null> {
    return queryDefaultLibraryBranchId(manager, libraryId);
  }

  listActiveRoster(manager: EntityManager, libraryId: string, branchId: string, page: number, limit: number): Promise<ManagerStaffPagedResult<ManagerStaffRosterItem>> {
    return queryActiveStaffRoster(manager, libraryId, branchId, page, limit);
  }

  listAttendanceByDate(manager: EntityManager, libraryId: string, branchId: string, date: string, page: number, limit: number): Promise<ManagerStaffPagedResult<ManagerStaffAttendanceRecord>> {
    return queryStaffAttendanceByDate(manager, libraryId, branchId, date, page, limit);
  }

  listLeaves(manager: EntityManager, libraryId: string, branchId: string, page: number, limit: number): Promise<ManagerStaffPagedResult<ManagerStaffLeaveRecord>> {
    return queryStaffLeaves(manager, libraryId, branchId, page, limit);
  }

  async getActiveBranchStaff(manager: EntityManager, libraryId: string, branchId: string, staffId: string): Promise<{ id: string; name: string } | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id, name FROM public.admin_staff
        WHERE id = $3::uuid AND library_id = $1::uuid AND branch_id = $2::uuid
          AND status::text = 'ACTIVE' AND deleted_at IS NULL LIMIT 1`,
      [libraryId, branchId, staffId],
    )) as Array<{ id: string; name: string }>;
    return rows[0] ? { id: rows[0].id, name: rows[0].name } : null;
  }

  async upsertPunch(
    manager: EntityManager,
    params: {
      libraryId: string; branchId: string; staffId: string; staffName: string; attendanceDate: string;
      action: 'CHECK_IN' | 'CHECK_OUT' | 'MARK'; status: ManagerStaffAttendanceStatus;
      shiftName: string | null; note: string | null; actorId: string | null; actorRole: string; requestId: string;
    },
  ): Promise<ManagerStaffAttendanceRecord> {
    let r: PunchDbRow;
    if (params.action === 'CHECK_OUT') {
      const openRow = await findOpenCheckInForCheckoutTx(manager, params.libraryId, params.branchId, params.staffId, params.attendanceDate);
      const updated = unwrapRows<PunchDbRow>(await manager.query(
        `UPDATE public.admin_staff_attendance
            SET check_out_at = clock_timestamp(),
                shift_name = COALESCE($3, shift_name),
                regularization_note = COALESCE($4, regularization_note),
                total_hours = GREATEST(0, ROUND(EXTRACT(EPOCH FROM (clock_timestamp() - check_in_at)) / 3600.0, 2)),
                revision = revision + 1, updated_at = CURRENT_TIMESTAMP
          WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL
          RETURNING id::text AS id, staff_id::text AS staff_id, attendance_date::text AS attendance_date,
                    status::text AS status, check_in_at::text AS check_in_at, check_out_at::text AS check_out_at,
                    total_hours::text AS total_hours, shift_name, regularization_note`,
        [openRow.id, params.libraryId, params.shiftName, params.note],
      ));
      r = updated[0]!;
    } else {
      const isCheckIn = params.action === 'CHECK_IN';
      const rows = unwrapRows<PunchDbRow>(await manager.query(
        `INSERT INTO public.admin_staff_attendance
           (id, library_id, branch_id, staff_id, attendance_date, status, shift_name, regularization_note, check_in_at, check_out_at, total_hours, revision)
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::date, $6::public.admin_staff_attendance_status_enum, $7, $8,
                 CASE WHEN $9::boolean THEN clock_timestamp() ELSE NULL END, NULL, 0, 0)
         ON CONFLICT (library_id, staff_id, attendance_date) WHERE deleted_at IS NULL
         DO UPDATE SET
           status = EXCLUDED.status,
           shift_name = COALESCE(EXCLUDED.shift_name, public.admin_staff_attendance.shift_name),
           regularization_note = COALESCE(EXCLUDED.regularization_note, public.admin_staff_attendance.regularization_note),
           check_in_at = CASE WHEN $9::boolean THEN COALESCE(public.admin_staff_attendance.check_in_at, clock_timestamp()) ELSE public.admin_staff_attendance.check_in_at END,
           revision = public.admin_staff_attendance.revision + 1, updated_at = CURRENT_TIMESTAMP
         RETURNING id::text AS id, staff_id::text AS staff_id, attendance_date::text AS attendance_date,
                   status::text AS status, check_in_at::text AS check_in_at, check_out_at::text AS check_out_at,
                   total_hours::text AS total_hours, shift_name, regularization_note`,
        [randomUUID(), params.libraryId, params.branchId, params.staffId, params.attendanceDate, params.status, params.shiftName, params.note, isCheckIn],
      ));
      r = rows[0]!;
    }
    const effectiveDate = toStaffDateOnly(r.attendance_date);
    const totalHours = String(r.total_hours ?? '0');
    await recordStaffAuditAndOutboxTx(manager, {
      libraryId: params.libraryId, actorId: params.actorId, actorRole: params.actorRole, requestId: params.requestId,
      resourceType: 'admin_staff_attendance', resourceId: r.id, operation: 'STAFF_ATTENDANCE_MARKED',
      eventType: MANAGER_ATTENDANCE_STAFF_EVENTS.MARKED, detail: `Manager ${params.action} for staff ${params.staffId}`,
      payload: { libraryId: params.libraryId, branchId: params.branchId, staffId: params.staffId, attendanceDate: effectiveDate, action: params.action, status: r.status, totalHours, shiftName: r.shift_name },
    });
    return {
      id: r.id, staffId: r.staff_id, staffName: params.staffName, attendanceDate: effectiveDate,
      status: r.status, checkInAt: r.check_in_at, checkOutAt: r.check_out_at,
      totalHours, shiftName: r.shift_name, note: r.regularization_note,
    };
  }

  async createLeaveRequest(
    manager: EntityManager,
    params: {
      libraryId: string; branchId: string; staffId: string; staffName: string; fromDate: string; toDate: string;
      leaveType: string; daysCount: number; reason: string; actorId: string | null; actorRole: string; requestId: string;
    },
  ): Promise<ManagerStaffLeaveRecord> {
    const rows = unwrapRows<{ id: string; staff_id: string; from_date: Date | string; to_date: Date | string; leave_type: string; days_count: number; reason: string; status: string }>(
      await manager.query(
        `INSERT INTO public.admin_staff_leave_requests
           (id, library_id, branch_id, staff_id, from_date, to_date, leave_type, days_count, reason, status)
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::date, $6::date, $7::public.admin_staff_leave_requests_leave_type_enum, $8::int, $9, 'PENDING'::public.admin_staff_leave_requests_status_enum)
         RETURNING id::text AS id, staff_id::text AS staff_id, from_date::text AS from_date, to_date::text AS to_date,
                   leave_type::text AS leave_type, days_count, reason, status::text AS status`,
        [randomUUID(), params.libraryId, params.branchId, params.staffId, params.fromDate, params.toDate, params.leaveType, params.daysCount, params.reason],
      ),
    );
    const r = rows[0]!;
    await recordStaffAuditAndOutboxTx(manager, {
      libraryId: params.libraryId, actorId: params.actorId, actorRole: params.actorRole, requestId: params.requestId,
      resourceType: 'admin_staff_leave_requests', resourceId: r.id, operation: 'STAFF_LEAVE_REQUESTED',
      eventType: MANAGER_ATTENDANCE_STAFF_EVENTS.LEAVE_REQUESTED, detail: `Manager submitted leave for staff ${params.staffId}`,
      payload: { libraryId: params.libraryId, branchId: params.branchId, staffId: params.staffId, fromDate: params.fromDate, toDate: params.toDate, leaveType: params.leaveType, daysCount: Number(r.days_count) },
    });
    return {
      id: r.id, staffId: r.staff_id, staffName: params.staffName, fromDate: toStaffDateOnly(r.from_date),
      toDate: toStaffDateOnly(r.to_date), leaveType: r.leave_type, daysCount: Number(r.days_count), reason: r.reason, status: r.status,
    };
  }
}
