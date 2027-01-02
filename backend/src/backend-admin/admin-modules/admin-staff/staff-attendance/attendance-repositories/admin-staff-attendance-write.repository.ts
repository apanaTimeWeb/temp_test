// RESPONSIBILITY: Concern-split write repository for staff attendance, roster slots, leaves, audit logs, and outbox events.
// FLOW: AdminStaffAttendanceService -> AdminStaffAttendanceWriteRepository -> PostgreSQL (TENANT_DB)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { ADMIN_STAFF_ATTENDANCE_OUTBOX_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-constants/admin-staff-attendance.constants.js';
import { AdminStaffAttendanceConflictException } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-exceptions/admin-staff-attendance.exceptions.js';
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
import type {
  AttendanceAuditLogEntry,
  AttendanceOutboxEventEntry,
  CreateLeaveRequestInput,
  CreateRosterSlotInput,
  UpsertAttendanceInput,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-types/admin-staff-attendance.types.js';

@Injectable()
export class AdminStaffAttendanceWriteRepository {
  /** Upserts daily staff attendance for active (non-deleted) rows matching the partial unique index. */
  async upsertAttendance(manager: EntityManager, input: UpsertAttendanceInput): Promise<AdminStaffAttendanceRecordDomain> {
    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_staff_attendance (
        library_id, branch_id, staff_id, attendance_date, shift_name, shift_type,
        shift_timing, total_hours, status, check_in_at, check_out_at, regularization_note
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4::date, $5, $6,
        $7, $8::numeric, $9::public.admin_staff_attendance_status_enum,
        $10::timestamptz, $11::timestamptz, $12
      )
      ON CONFLICT (library_id, staff_id, attendance_date) WHERE deleted_at IS NULL
      DO UPDATE SET
        branch_id = EXCLUDED.branch_id,
        status = EXCLUDED.status,
        shift_name = COALESCE(EXCLUDED.shift_name, public.admin_staff_attendance.shift_name),
        shift_type = COALESCE(EXCLUDED.shift_type, public.admin_staff_attendance.shift_type),
        shift_timing = COALESCE(EXCLUDED.shift_timing, public.admin_staff_attendance.shift_timing),
        total_hours = COALESCE(EXCLUDED.total_hours, public.admin_staff_attendance.total_hours),
        check_in_at = COALESCE(EXCLUDED.check_in_at, public.admin_staff_attendance.check_in_at),
        check_out_at = COALESCE(EXCLUDED.check_out_at, public.admin_staff_attendance.check_out_at),
        regularization_note = COALESCE(EXCLUDED.regularization_note, public.admin_staff_attendance.regularization_note),
        updated_at = NOW(),
        revision = public.admin_staff_attendance.revision + 1
      RETURNING id, library_id, branch_id, staff_id, attendance_date, shift_name, shift_type,
                shift_timing, total_hours, status::text AS status, check_in_at, check_out_at,
                regularization_note, created_at, updated_at`,
      [
        input.libraryId, input.branchId, input.staffId, input.attendanceDate,
        input.shiftName, input.shiftType, input.shiftTiming, input.totalHours,
        input.status, input.checkInAt, input.checkOutAt, input.regularizationNote,
      ],
    )) as AdminStaffAttendanceSqlRow[];
    return mapAttendanceRow(rows[0]!);
  }

  /** Creates a weekly staff shift roster slot. */
  async createRosterSlot(manager: EntityManager, input: CreateRosterSlotInput): Promise<AdminStaffRosterSlotDomain> {
    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_staff_roster_slots (library_id, branch_id, staff_id, shift_type, timing, days_active)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6::jsonb)
       RETURNING id, library_id, branch_id, staff_id, shift_type, timing, days_active, created_at, updated_at`,
      [input.libraryId, input.branchId, input.staffId, input.shiftType, input.timing, JSON.stringify(input.daysActive)],
    )) as AdminStaffRosterSqlRow[];
    return mapRosterRow(rows[0]!);
  }

  /** Creates a staff leave request with initial PENDING status after overlap guard and server-derived daysCount. */
  async createLeaveRequest(manager: EntityManager, input: CreateLeaveRequestInput): Promise<AdminStaffLeaveRequestDomain> {
    await manager.query(
      `SELECT id FROM public.admin_staff WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [input.libraryId, input.staffId],
    );
    const overlap = (await manager.query(
      `SELECT id::text AS id FROM public.admin_staff_leave_requests
        WHERE library_id = $1::uuid AND staff_id = $2::uuid AND deleted_at IS NULL
          AND status::text IN ('PENDING', 'APPROVED')
          AND from_date <= $4::date AND to_date >= $3::date
        LIMIT 1`,
      [input.libraryId, input.staffId, input.fromDate, input.toDate],
    )) as Array<{ id?: string }>;
    if (overlap[0]?.id) {
      throw new AdminStaffAttendanceConflictException('Leave request overlaps an existing pending or approved leave');
    }
    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_staff_leave_requests (
        library_id, branch_id, staff_id, from_date, to_date, leave_type, days_count, reason, status
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4::date, $5::date,
        $6::public.admin_staff_leave_requests_leave_type_enum, ($5::date - $4::date + 1)::int, $7,
        'PENDING'::public.admin_staff_leave_requests_status_enum
      )
      RETURNING id, library_id, branch_id, staff_id, from_date, to_date,
                leave_type::text AS leave_type, days_count, reason, status::text AS status,
                created_at, updated_at`,
      [input.libraryId, input.branchId, input.staffId, input.fromDate, input.toDate, input.leaveType, input.reason],
    )) as AdminStaffLeaveSqlRow[];
    return mapLeaveRow(rows[0]!);
  }

  /** Transitions a PENDING leave request to APPROVED or REJECTED. */
  async updateLeaveDecision(
    manager: EntityManager,
    libraryId: string,
    id: string,
    status: 'APPROVED' | 'REJECTED',
    branchId?: string,
  ): Promise<AdminStaffLeaveRequestDomain | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_staff_leave_requests
          SET status = $3::public.admin_staff_leave_requests_status_enum, updated_at = NOW(), revision = revision + 1
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($4::uuid IS NULL OR branch_id = $4::uuid)
          AND status = 'PENDING'::public.admin_staff_leave_requests_status_enum
          AND deleted_at IS NULL
        RETURNING id, library_id, branch_id, staff_id, from_date, to_date,
                  leave_type::text AS leave_type, days_count, reason, status::text AS status,
                  created_at, updated_at`,
      [libraryId, id, status, branchId ?? null],
    )) as AdminStaffLeaveSqlRow[];
    if (rows[0] && status === 'APPROVED') {
      const l = rows[0];
      await manager.query(
        `INSERT INTO public.admin_staff_attendance (library_id, branch_id, staff_id, attendance_date, total_hours, status, regularization_note)
         SELECT $1::uuid, $2::uuid, $3::uuid, gs::date, 0::numeric, 'ON_LEAVE'::public.admin_staff_attendance_status_enum, $6
           FROM generate_series($4::date, $5::date, '1 day'::interval) AS gs
         ON CONFLICT (library_id, staff_id, attendance_date) WHERE deleted_at IS NULL
         DO UPDATE SET branch_id = EXCLUDED.branch_id, status = 'ON_LEAVE'::public.admin_staff_attendance_status_enum,
                       regularization_note = EXCLUDED.regularization_note, updated_at = NOW(), revision = public.admin_staff_attendance.revision + 1
         WHERE public.admin_staff_attendance.status NOT IN ('PRESENT'::public.admin_staff_attendance_status_enum, 'LATE'::public.admin_staff_attendance_status_enum)`,
        [libraryId, l.branch_id, l.staff_id, l.from_date, l.to_date, `Approved leave (${l.leave_type})`],
      );
    }
    return rows[0] ? mapLeaveRow(rows[0]) : null;
  }

  /** Inserts an immutable audit log record inside the caller transaction. */
  async writeAuditLog(manager: EntityManager, entry: AttendanceAuditLogEntry): Promise<void> {
    await manager.query(
      `INSERT INTO public.audit_logs (
        id, library_id, actor_id, actor_role, operation, occurred_at, outcome,
        resource_type, resource_id, request_id, reason, old_value, new_value
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS',
        $6, $7, $8::uuid, $9, $10::jsonb, $11::jsonb
      )`,
      [
        randomUUID(), entry.libraryId, entry.actorId, entry.actorRole, entry.operation,
        entry.resourceType, entry.resourceId, entry.requestId, entry.reason,
        entry.oldValue ? JSON.stringify(entry.oldValue) : null,
        entry.newValue ? JSON.stringify(entry.newValue) : null,
      ],
    );
  }

  /** Inserts a transactional outbox event inside the caller transaction (Rule 50). */
  async writeOutboxEvent(manager: EntityManager, entry: AttendanceOutboxEventEntry): Promise<void> {
    const eventId = randomUUID();
    await manager.query(
      `INSERT INTO public.outbox_events
        (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
       VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
      [randomUUID(), eventId, entry.eventType, entry.aggregateId, JSON.stringify({ ...entry.payload, eventId }), ADMIN_STAFF_ATTENDANCE_OUTBOX_SCHEMA_VERSION],
    );
  }
}
