// RESPONSIBILITY: Eligibility, blacklist, time-window, and overstay-fine policy guards for daily attendance writes (U25-B02, U25-B03, U25-B05, U25-B09).
// FLOW: ManagerAttendanceDailyRepository -> manager-attendance-daily-write.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import {
  ManagerAttendanceDailyConflictException,
  ManagerAttendanceDailyValidationException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-exceptions/manager-attendance-daily.exceptions.js';
import { resolveOverstayFinePolicyMinorTx } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-repositories/manager-attendance-daily-streak.helper.js';

import type { EntityManager } from 'typeorm';
import type { MarkManagerDailyAttendanceDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-dto/manager-attendance-daily.dto.js';

export interface DailyAttendanceMemberRow {
  readonly id: string;
  readonly branch_id: string;
  readonly shift_id: string | null;
  readonly seat_id: string | null;
  readonly status?: string;
  readonly expiry_date?: string | null;
  readonly phone?: string | null;
  readonly shift_start?: string | null;
  readonly shift_end?: string | null;
}

const CHECK_IN_STATUSES = new Set(['PRESENT', 'LATE', 'CHECKED_IN', 'OVERSTAY', 'CHECKED_OUT']);

function parseHhMmToMinutes(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const m = /^([01]\d|2[0-3]):([0-5]\d)/.exec(raw.trim());
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

/**
 * Blocks non-ACTIVE (suspended/expired/blocked), plan-expired, and blacklisted members from checking in (U25-B02).
 */
export async function assertMemberEligibleForAttendanceTx(
  manager: EntityManager,
  libraryId: string,
  member: DailyAttendanceMemberRow,
  status: string,
  targetDate: string,
): Promise<void> {
  if (!CHECK_IN_STATUSES.has(status)) return;
  const memberStatus = String(member.status ?? '').toUpperCase();
  if (memberStatus === 'BLOCKED') {
    throw new ManagerAttendanceDailyConflictException('Blacklisted/blocked member cannot be checked in.');
  }
  if (memberStatus !== 'ACTIVE') {
    throw new ManagerAttendanceDailyConflictException(`Member status ${memberStatus || 'UNKNOWN'} cannot be checked in.`);
  }
  if (member.expiry_date && member.expiry_date.slice(0, 10) < targetDate) {
    throw new ManagerAttendanceDailyConflictException('Member subscription has expired; renewal required before check-in.');
  }
  const phoneDigits = String(member.phone ?? '').replace(/\D/g, '').slice(-10);
  const banRows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_blacklist_entries
      WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'BLACKLISTED'
        AND (ban_valid_until IS NULL OR ban_valid_until >= $4::date)
        AND (ban_scope::text = 'NETWORK_WIDE' OR branch_id = $2::uuid)
        AND (member_id = $3::uuid OR ($5::text <> '' AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '\\D', '', 'g'), 10) = $5::text))
      LIMIT 1`,
    [libraryId, member.branch_id, member.id, targetDate, phoneDigits.length >= 7 ? phoneDigits : ''],
  )) as Array<{ id: string }>;
  if (banRows[0]) {
    throw new ManagerAttendanceDailyConflictException('Blacklisted/blocked member cannot be checked in.');
  }
}

/**
 * Validates CHECKED_OUT requires an effective inTime and non-overnight shifts enforce outTime >= inTime (U25-B03, U25-B09).
 */
export function validateAttendanceTimeInvariants(
  dto: MarkManagerDailyAttendanceDto,
  existingInTime: string | null | undefined,
  member: DailyAttendanceMemberRow,
): void {
  const effectiveIn = dto.inTime !== undefined && dto.inTime !== '' ? dto.inTime : (existingInTime ?? null);
  const effectiveOut = dto.outTime !== undefined && dto.outTime !== '' ? dto.outTime : null;
  if (dto.status === 'CHECKED_OUT' && !effectiveIn) {
    throw new ManagerAttendanceDailyValidationException('Check-in time is required before marking CHECKED_OUT.');
  }
  const inMin = parseHhMmToMinutes(effectiveIn);
  const outMin = parseHhMmToMinutes(effectiveOut);
  if (inMin === null || outMin === null) return;
  const shiftStart = parseHhMmToMinutes(member.shift_start);
  const shiftEnd = parseHhMmToMinutes(member.shift_end);
  const isOvernightShift = shiftStart !== null && shiftEnd !== null && shiftEnd <= shiftStart;
  if (!isOvernightShift && outMin < inMin) {
    throw new ManagerAttendanceDailyValidationException('Check-out time cannot be earlier than check-in time.');
  }
}

/**
 * Enforces server-policy overstay fine calculation; rejects unauthorized client fine amounts (U25-B05).
 */
export async function applyServerOverstayFineTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
  targetDate: string,
  dto: MarkManagerDailyAttendanceDto,
): Promise<void> {
  const isOverstay = dto.status === 'OVERSTAY' || dto.isOverstay === true;
  const clientFine = dto.overstayFineMinor ?? 0;
  if (!isOverstay && clientFine <= 0) return;

  const policyFine = await resolveOverstayFinePolicyMinorTx(manager, libraryId);
  if (clientFine > 0 && (policyFine === null || clientFine !== policyFine)) {
    throw new ManagerAttendanceDailyValidationException(
      'Client-supplied overstay fine is not permitted; fines must follow branch policy.',
    );
  }
  if (!isOverstay || policyFine === null || policyFine <= 0) return;
  if (dto.applyOverstayFine === false) return;

  const existingFine = (await manager.query(
    `SELECT 1 FROM public.manager_fines
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
        AND fine_type = 'LATE_FEE'::public.manager_fines_fine_type_enum
        AND due_date = $4::date AND deleted_at IS NULL
      LIMIT 1`,
    [libraryId, branchId, memberId, targetDate],
  )) as Array<{ '?column?': number }>;
  if (existingFine[0]) return;

  await manager.query(
    `INSERT INTO public.manager_fines (
       id, library_id, branch_id, member_id, fine_type, amount_minor, waived_minor,
       currency, days_overdue, due_date, status
     ) VALUES (
       $1::uuid, $2::uuid, $3::uuid, $4::uuid,
       'LATE_FEE'::public.manager_fines_fine_type_enum, $5::bigint, 0,
       'INR', 0, $6::date, 'PENDING'::public.manager_fines_status_enum
     )`,
    [randomUUID(), libraryId, branchId, memberId, String(policyFine), targetDate],
  );
}
