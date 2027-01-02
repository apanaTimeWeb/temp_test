// RESPONSIBILITY: Business-clock, night-shift checkout, leave overlap/day-count, and audit/outbox helpers for attendance-staff.
// FLOW: ManagerAttendanceStaffService / Repository -> manager-attendance-staff-write.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { BadRequestException, ConflictException } from '@nestjs/common';

import {
  MANAGER_ATTENDANCE_STAFF_DEFAULT_TIMEZONE,
  MANAGER_ATTENDANCE_STAFF_MAX_LEAVE_DAYS,
  type ManagerStaffAttendanceStatus,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-constants/manager-attendance-staff.constants.js';

import type { EntityManager } from 'typeorm';

export interface OpenStaffCheckInRow {
  readonly id: string;
  readonly staff_id: string;
  readonly attendance_date: Date | string;
  readonly status: ManagerStaffAttendanceStatus;
  readonly check_in_at: string;
  readonly check_out_at: string | null;
  readonly shift_name: string | null;
  readonly regularization_note: string | null;
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseIsoDateUtcMs(dateStr: string): number {
  const m = ISO_DATE_RE.exec(dateStr.trim());
  if (!m) throw new BadRequestException('Date must be valid YYYY-MM-DD');
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const ms = Date.UTC(y, mo - 1, d);
  const check = new Date(ms);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() + 1 !== mo || check.getUTCDate() !== d) {
    throw new BadRequestException('Date must be a valid calendar date');
  }
  return ms;
}

export function previousIsoDate(dateStr: string): string {
  const ms = parseIsoDateUtcMs(dateStr) - 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

export function computeInclusiveLeaveDays(fromDate: string, toDate: string): number {
  const fromMs = parseIsoDateUtcMs(fromDate);
  const toMs = parseIsoDateUtcMs(toDate);
  if (fromMs > toMs) throw new BadRequestException('fromDate must be on or before toDate');
  const days = Math.round((toMs - fromMs) / 86_400_000) + 1;
  if (days > MANAGER_ATTENDANCE_STAFF_MAX_LEAVE_DAYS) {
    throw new BadRequestException(`Leave duration cannot exceed ${MANAGER_ATTENDANCE_STAFF_MAX_LEAVE_DAYS} days`);
  }
  return days;
}

export async function resolveTenantBusinessDate(manager: EntityManager, libraryId: string): Promise<string> {
  const rows = (await manager.query(
    `SELECT (NOW() AT TIME ZONE COALESCE(
       (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
       $2::text
     ))::date::text AS "businessDate"`,
    [libraryId, MANAGER_ATTENDANCE_STAFF_DEFAULT_TIMEZONE],
  )) as Array<{ businessDate?: string }>;
  const fromDb = rows[0]?.businessDate;
  if (fromDb && ISO_DATE_RE.test(fromDb.slice(0, 10))) return fromDb.slice(0, 10);
  return new Intl.DateTimeFormat('en-CA', { timeZone: MANAGER_ATTENDANCE_STAFF_DEFAULT_TIMEZONE }).format(new Date());
}

/**
 * Finds the active open check-in row for CHECK_OUT on `attendanceDate` or the prior calendar day (overnight shift).
 * Fails closed with 409 Conflict when no open session exists or the staff member is marked ABSENT.
 */
export async function findOpenCheckInForCheckoutTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  staffId: string,
  attendanceDate: string,
): Promise<OpenStaffCheckInRow> {
  const prevDate = previousIsoDate(attendanceDate);
  const rows = (await manager.query(
    `SELECT id::text AS id, staff_id::text AS staff_id, attendance_date::text AS attendance_date,
            status::text AS status, check_in_at::text AS check_in_at, check_out_at::text AS check_out_at,
            shift_name, regularization_note
       FROM public.admin_staff_attendance
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND staff_id = $3::uuid
        AND attendance_date IN ($4::date, $5::date)
        AND deleted_at IS NULL
        AND check_in_at IS NOT NULL
        AND check_out_at IS NULL
        AND status::text <> 'ABSENT'
      ORDER BY attendance_date DESC, check_in_at DESC
      LIMIT 1
      FOR UPDATE`,
    [libraryId, branchId, staffId, attendanceDate, prevDate],
  )) as OpenStaffCheckInRow[];
  if (!rows[0]) {
    throw new ConflictException('Cannot check out without an active open check-in session.');
  }
  return rows[0];
}

export async function assertNoOverlappingLeaveTx(
  manager: EntityManager,
  libraryId: string,
  _branchId: string,
  staffId: string,
  fromDate: string,
  toDate: string,
): Promise<void> {
  await manager.query(
    `SELECT id FROM public.admin_staff WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
    [libraryId, staffId],
  );
  const rows = (await manager.query(
    `SELECT id::text AS id
       FROM public.admin_staff_leave_requests
      WHERE library_id = $1::uuid AND staff_id = $2::uuid
        AND deleted_at IS NULL
        AND status::text IN ('PENDING', 'APPROVED')
        AND from_date <= $4::date
        AND to_date >= $3::date
      LIMIT 1`,
    [libraryId, staffId, fromDate, toDate],
  )) as Array<{ id: string }>;
  if (rows[0]) {
    throw new ConflictException('An overlapping pending or approved leave request already exists for these dates.');
  }
}

export async function recordStaffAuditAndOutboxTx(
  manager: EntityManager,
  params: {
    readonly libraryId: string;
    readonly actorId: string | null;
    readonly actorRole: string;
    readonly requestId: string;
    readonly resourceType: 'admin_staff_attendance' | 'admin_staff_leave_requests';
    readonly resourceId: string;
    readonly operation: string;
    readonly eventType: string;
    readonly detail: string;
    readonly payload: Record<string, unknown>;
  },
): Promise<void> {
  await manager.query(
    `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, library_id, detail)
     VALUES ($1::uuid, $2::uuid, $3, $4, clock_timestamp(), 'SUCCESS', $5, $6::text, $7::uuid, $8::uuid, $9)`,
    [randomUUID(), params.actorId, params.actorRole, params.operation, params.resourceType, params.resourceId, params.requestId, params.libraryId, params.detail],
  );
  await manager.query(
    `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
     VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, clock_timestamp(), 0, 'PENDING')`,
    [randomUUID(), randomUUID(), params.eventType, params.resourceId, JSON.stringify({ ...params.payload, eventType: params.eventType, actorId: params.actorId, requestId: params.requestId })],
  );
}
