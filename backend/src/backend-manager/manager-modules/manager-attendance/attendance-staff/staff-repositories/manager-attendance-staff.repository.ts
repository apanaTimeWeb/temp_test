// RESPONSIBILITY: Scoped PostgreSQL reads/writes sharing public.admin_staff* tables safely (S23 #1b).
// FLOW: ManagerAttendanceStaffService -> ManagerAttendanceStaffRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';

import {
  MANAGER_ATTENDANCE_STAFF_EVENTS,
  type ManagerStaffAttendanceRecord,
  type ManagerStaffAttendanceStatus,
  type ManagerStaffLeaveRecord,
  type ManagerStaffRosterItem,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-constants/manager-attendance-staff.constants.js';

import type { EntityManager } from 'typeorm';

function toDateOnly(v: Date | string): string {
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v).slice(0, 10);
}

function unwrapRows<T>(result: unknown): T[] {
  if (Array.isArray(result) && result.length === 2 && Array.isArray(result[0])) return result[0] as T[];
  return Array.isArray(result) ? (result as T[]) : [];
}

@Injectable()
export class ManagerAttendanceStaffRepository {
  async listActiveRoster(manager: EntityManager, libraryId: string, branchId: string): Promise<ManagerStaffRosterItem[]> {
    const rows = (await manager.query(
      `SELECT id::text AS id, staff_code, name, role_label, status::text AS status
         FROM public.admin_staff
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND status::text = 'ACTIVE' AND deleted_at IS NULL
        ORDER BY name ASC, id ASC LIMIT 200`,
      [libraryId, branchId],
    )) as Array<{ id: string; staff_code: string | null; name: string; role_label: string; status: string }>;
    return rows.map((r) => ({ id: r.id, staffCode: r.staff_code, name: r.name, roleLabel: r.role_label, status: r.status }));
  }

  async staffBelongsToBranch(manager: EntityManager, libraryId: string, branchId: string, staffId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 FROM public.admin_staff
        WHERE id = $3::uuid AND library_id = $1::uuid AND branch_id = $2::uuid
          AND status::text = 'ACTIVE' AND deleted_at IS NULL LIMIT 1`,
      [libraryId, branchId, staffId],
    )) as Array<unknown>;
    return rows.length > 0;
  }

  async listAttendanceByDate(manager: EntityManager, libraryId: string, branchId: string, date: string): Promise<ManagerStaffAttendanceRecord[]> {
    const rows = (await manager.query(
      `SELECT a.id::text AS id, a.staff_id::text AS staff_id, s.name AS staff_name,
              a.attendance_date::text AS attendance_date, a.status::text AS status,
              a.check_in_at::text AS check_in_at, a.check_out_at::text AS check_out_at,
              a.total_hours::text AS total_hours, a.shift_name, a.regularization_note
         FROM public.admin_staff_attendance a
         INNER JOIN public.admin_staff s ON s.id = a.staff_id AND s.library_id = a.library_id AND s.deleted_at IS NULL
        WHERE a.library_id = $1::uuid AND a.branch_id = $2::uuid AND a.attendance_date = $3::date AND a.deleted_at IS NULL
        ORDER BY s.name ASC, a.id ASC LIMIT 200`,
      [libraryId, branchId, date],
    )) as Array<{ id: string; staff_id: string; staff_name: string; attendance_date: Date | string; status: ManagerStaffAttendanceStatus; check_in_at: string | null; check_out_at: string | null; total_hours: string; shift_name: string | null; regularization_note: string | null }>;
    return rows.map((r) => ({
      id: r.id, staffId: r.staff_id, staffName: r.staff_name, attendanceDate: toDateOnly(r.attendance_date),
      status: r.status, checkInAt: r.check_in_at, checkOutAt: r.check_out_at,
      totalHours: String(r.total_hours ?? '0'), shiftName: r.shift_name, note: r.regularization_note,
    }));
  }

  async upsertPunch(
    manager: EntityManager,
    params: {
      libraryId: string; branchId: string; staffId: string; attendanceDate: string;
      action: 'CHECK_IN' | 'CHECK_OUT' | 'MARK'; status: ManagerStaffAttendanceStatus;
      shiftName: string | null; note: string | null; actorId: string | null; actorRole: string; requestId: string;
    },
  ): Promise<ManagerStaffAttendanceRecord> {
    const isCheckIn = params.action === 'CHECK_IN';
    const isCheckOut = params.action === 'CHECK_OUT';
    const rows = unwrapRows<{ id: string; staff_id: string; attendance_date: Date | string; status: ManagerStaffAttendanceStatus; check_in_at: string | null; check_out_at: string | null; total_hours: string; shift_name: string | null; regularization_note: string | null }>(
      await manager.query(
        `INSERT INTO public.admin_staff_attendance
           (id, library_id, branch_id, staff_id, attendance_date, status, shift_name, regularization_note, check_in_at, check_out_at, total_hours, revision)
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::date, $6::public.admin_staff_attendance_status_enum, $7, $8,
                 CASE WHEN $9::boolean THEN clock_timestamp() ELSE NULL END,
                 CASE WHEN $10::boolean THEN clock_timestamp() ELSE NULL END, 0, 0)
         ON CONFLICT (library_id, staff_id, attendance_date) WHERE deleted_at IS NULL
         DO UPDATE SET
           status = CASE WHEN $10::boolean THEN public.admin_staff_attendance.status ELSE EXCLUDED.status END,
           shift_name = COALESCE(EXCLUDED.shift_name, public.admin_staff_attendance.shift_name),
           regularization_note = COALESCE(EXCLUDED.regularization_note, public.admin_staff_attendance.regularization_note),
           check_in_at = CASE WHEN $9::boolean THEN COALESCE(public.admin_staff_attendance.check_in_at, clock_timestamp()) ELSE public.admin_staff_attendance.check_in_at END,
           check_out_at = CASE WHEN $10::boolean THEN clock_timestamp() ELSE public.admin_staff_attendance.check_out_at END,
           total_hours = CASE WHEN $10::boolean AND public.admin_staff_attendance.check_in_at IS NOT NULL
             THEN GREATEST(0, ROUND(EXTRACT(EPOCH FROM (clock_timestamp() - public.admin_staff_attendance.check_in_at)) / 3600.0, 2))
             ELSE public.admin_staff_attendance.total_hours END,
           revision = public.admin_staff_attendance.revision + 1,
           updated_at = CURRENT_TIMESTAMP
         RETURNING id::text AS id, staff_id::text AS staff_id, attendance_date::text AS attendance_date,
                   status::text AS status, check_in_at::text AS check_in_at, check_out_at::text AS check_out_at,
                   total_hours::text AS total_hours, shift_name, regularization_note`,
        [randomUUID(), params.libraryId, params.branchId, params.staffId, params.attendanceDate, params.status, params.shiftName, params.note, isCheckIn, isCheckOut],
      ),
    );
    const r = rows[0]!;
    await this.recordAuditAndOutbox(manager, {
      libraryId: params.libraryId, branchId: params.branchId, actorId: params.actorId, actorRole: params.actorRole,
      requestId: params.requestId, resourceId: r.id, operation: 'STAFF_ATTENDANCE_MARKED',
      eventType: MANAGER_ATTENDANCE_STAFF_EVENTS.MARKED, detail: `Manager ${params.action} for staff ${params.staffId}`,
      payload: { libraryId: params.libraryId, branchId: params.branchId, staffId: params.staffId, attendanceDate: params.attendanceDate, action: params.action, status: r.status },
    });
    return {
      id: r.id, staffId: r.staff_id, staffName: '', attendanceDate: toDateOnly(r.attendance_date),
      status: r.status, checkInAt: r.check_in_at, checkOutAt: r.check_out_at,
      totalHours: String(r.total_hours ?? '0'), shiftName: r.shift_name, note: r.regularization_note,
    };
  }

  async listLeaves(manager: EntityManager, libraryId: string, branchId: string): Promise<ManagerStaffLeaveRecord[]> {
    const rows = (await manager.query(
      `SELECT l.id::text AS id, l.staff_id::text AS staff_id, s.name AS staff_name,
              l.from_date::text AS from_date, l.to_date::text AS to_date, l.leave_type::text AS leave_type,
              l.days_count, l.reason, l.status::text AS status
         FROM public.admin_staff_leave_requests l
         INNER JOIN public.admin_staff s ON s.id = l.staff_id AND s.library_id = l.library_id AND s.deleted_at IS NULL
        WHERE l.library_id = $1::uuid AND l.branch_id = $2::uuid AND l.deleted_at IS NULL
        ORDER BY l.created_at DESC, l.id DESC LIMIT 100`,
      [libraryId, branchId],
    )) as Array<{ id: string; staff_id: string; staff_name: string; from_date: Date | string; to_date: Date | string; leave_type: string; days_count: number; reason: string; status: string }>;
    return rows.map((r) => ({
      id: r.id, staffId: r.staff_id, staffName: r.staff_name, fromDate: toDateOnly(r.from_date),
      toDate: toDateOnly(r.to_date), leaveType: r.leave_type, daysCount: Number(r.days_count), reason: r.reason, status: r.status,
    }));
  }

  async createLeaveRequest(
    manager: EntityManager,
    params: {
      libraryId: string; branchId: string; staffId: string; fromDate: string; toDate: string;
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
    await this.recordAuditAndOutbox(manager, {
      libraryId: params.libraryId, branchId: params.branchId, actorId: params.actorId, actorRole: params.actorRole,
      requestId: params.requestId, resourceId: r.id, operation: 'STAFF_LEAVE_REQUESTED',
      eventType: MANAGER_ATTENDANCE_STAFF_EVENTS.LEAVE_REQUESTED, detail: `Manager submitted leave for staff ${params.staffId}`,
      payload: { libraryId: params.libraryId, branchId: params.branchId, staffId: params.staffId, fromDate: params.fromDate, toDate: params.toDate, leaveType: params.leaveType },
    });
    return { id: r.id, staffId: r.staff_id, staffName: '', fromDate: toDateOnly(r.from_date), toDate: toDateOnly(r.to_date), leaveType: r.leave_type, daysCount: Number(r.days_count), reason: r.reason, status: r.status };
  }

  private async recordAuditAndOutbox(
    manager: EntityManager,
    params: { libraryId: string; branchId: string; actorId: string | null; actorRole: string; requestId: string; resourceId: string; operation: string; eventType: string; detail: string; payload: Record<string, unknown> },
  ): Promise<void> {
    await manager.query(
      `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, library_id, detail)
       VALUES ($1::uuid, $2::uuid, $3, $4, clock_timestamp(), 'SUCCESS', 'admin_staff_attendance', $5::text, $6::uuid, $7::uuid, $8)`,
      [randomUUID(), params.actorId, params.actorRole, params.operation, params.resourceId, params.requestId, params.libraryId, params.detail],
    );
    await manager.query(
      `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
       VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, clock_timestamp(), 0, 'PENDING')`,
      [randomUUID(), randomUUID(), params.eventType, params.resourceId, JSON.stringify({ ...params.payload, eventType: params.eventType, actorId: params.actorId, requestId: params.requestId })],
    );
  }
}
