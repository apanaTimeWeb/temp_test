// RESPONSIBILITY: Signed QR token resolution, exact lookup (zero fuzzy name/phone), blacklist phone check, and subscription expiry guard (U26-B01, U26-B02, U26-B03, U26-B06, U26-B10).
// FLOW: ManagerAttendanceQrScannerRepository -> manager-attendance-qr-scanner-guard.helper.ts -> PostgreSQL

import { verifySignedIdCardQrPayload } from '@/core/utils/qr-id-token.utils.js';

import { MANAGER_QR_SCANNER_EARLY_GRACE_MINUTES } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-constants/manager-attendance-qr-scanner.constants.js';
import {
  ManagerAttendanceQrScannerConflictException,
  ManagerAttendanceQrScannerForbiddenException,
  ManagerAttendanceQrScannerNotFoundException,
  ManagerAttendanceQrScannerValidationException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-exceptions/manager-attendance-qr-scanner.exceptions.js';
import { computeEarlyShiftMinutes, parseShiftMinutes } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-mappers/manager-attendance-qr-scanner.mapper.js';

import type { EntityManager } from 'typeorm';
import type { ScanManagerQrAttendanceDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-dto/manager-attendance-qr-scanner.dto.js';
import type {
  ManagerQrMemberDbRow,
  ManagerQrScannerClock,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-types/manager-attendance-qr-scanner.types.js';

const MEMBER_SELECT_SQL = `
  SELECT m.id::text AS id, m.branch_id::text AS branch_id, m.member_code, m.name, m.status::text AS status,
         m.expiry_date::text AS expiry_date, m.phone,
         m.shift_id::text AS shift_id, COALESCE(m.additional_shift_ids, '{}'::uuid[])::text[] AS additional_shift_ids, m.seat_id::text AS seat_id,
         sh.name AS shift_name, sh.start_time AS shift_start_time, sh.end_time AS shift_end_time, s.seat_code
    FROM public.admin_members m
    LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
    LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL`;

/**
 * Resolves a member using UUID, verified `idc1.` HMAC-SHA256 QR token, or exact member_code only.
 * Fuzzy `name` and `phone` matching are permanently disabled to prevent proxy check-in spoofing (U26-B01).
 */
export async function resolveVerifiedQrMemberTx(
  manager: EntityManager,
  libraryId: string,
  dto: ScanManagerQrAttendanceDto,
  scopedBranchId?: string,
): Promise<ManagerQrMemberDbRow> {
  if (dto.memberId) {
    const rows = (await manager.query(
      `${MEMBER_SELECT_SQL}
        WHERE m.library_id = $1::uuid AND m.id = $2::uuid
          AND ($3::uuid IS NULL OR m.branch_id = $3::uuid)
          AND m.deleted_at IS NULL
        FOR UPDATE OF m`,
      [libraryId, dto.memberId, scopedBranchId ?? null],
    )) as ManagerQrMemberDbRow[];
    if (!rows[0]) throw new ManagerAttendanceQrScannerNotFoundException('Member not found in tenant/branch scope.');
    return rows[0];
  }

  const rawInput = dto.smartId?.trim() ?? '';
  if (!rawInput) throw new ManagerAttendanceQrScannerValidationException('Either memberId or smartId is required');

  let lookupCode = rawInput;
  if (rawInput.startsWith('idc1.')) {
    const verified = verifySignedIdCardQrPayload(rawInput);
    if (!verified) {
      throw new ManagerAttendanceQrScannerForbiddenException('Invalid or tampered QR token signature.');
    }
    if (verified.cardId) {
      const cardRows = (await manager.query(
        `SELECT member_id::text AS member_id, status::text AS status FROM public.manager_member_id_cards
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
        [libraryId, verified.cardId],
      )) as Array<{ member_id?: string; status?: string }>;
      if (!cardRows[0]?.member_id) {
        throw new ManagerAttendanceQrScannerNotFoundException('Signed QR card not found in tenant scope.');
      }
      if (String(cardRows[0].status ?? '').toUpperCase() !== 'ACTIVE') {
        throw new ManagerAttendanceQrScannerForbiddenException('This ID card has been revoked or deactivated. Request the latest active card.');
      }
      lookupCode = cardRows[0].member_id;
    } else if (verified.smartId) {
      // OPS-04: Fail closed unless the latest non-deleted ID card is ACTIVE (and matches issuedDate if present).
      const cardRows = (await manager.query(
        `SELECT c.status::text AS status, c.issued_date::text AS issued_date
           FROM public.manager_member_id_cards c
           JOIN public.admin_members m ON m.id = c.member_id AND m.library_id = c.library_id AND m.deleted_at IS NULL
          WHERE c.library_id = $1::uuid AND LOWER(m.member_code) = LOWER($2) AND c.deleted_at IS NULL
          ORDER BY c.created_at DESC, c.id DESC
          LIMIT 1`,
        [libraryId, verified.smartId.trim()],
      )) as Array<{ status?: string; issued_date?: string | null }>;
      if (!cardRows[0]) {
        throw new ManagerAttendanceQrScannerForbiddenException('No active ID card record found for this signed QR token.');
      }
      if (String(cardRows[0].status ?? '').toUpperCase() !== 'ACTIVE') {
        throw new ManagerAttendanceQrScannerForbiddenException('This ID card has been revoked or deactivated. Request the latest active card.');
      }
      const latestIssuedDate = cardRows[0].issued_date ? String(cardRows[0].issued_date).slice(0, 10) : null;
      const tokenIssuedDate = verified.issuedDate ? String(verified.issuedDate).slice(0, 10) : null;
      if (tokenIssuedDate && latestIssuedDate && tokenIssuedDate !== latestIssuedDate) {
        throw new ManagerAttendanceQrScannerForbiddenException('This QR token belongs to an outdated ID card. Request the latest active card.');
      }
      lookupCode = verified.smartId.trim();
    } else {
      throw new ManagerAttendanceQrScannerForbiddenException('Signed QR token missing member identity.');
    }
  }

  const rows = (await manager.query(
    `${MEMBER_SELECT_SQL}
      WHERE m.library_id = $1::uuid
        AND ($3::uuid IS NULL OR m.branch_id = $3::uuid)
        AND m.deleted_at IS NULL
        AND (LOWER(m.member_code) = LOWER($2) OR m.id::text = LOWER($2))
      ORDER BY (LOWER(m.member_code) = LOWER($2)) DESC, m.id ASC
      LIMIT 1
      FOR UPDATE OF m`,
    [libraryId, lookupCode, scopedBranchId ?? null],
  )) as ManagerQrMemberDbRow[];
  if (!rows[0]) throw new ManagerAttendanceQrScannerNotFoundException('Member not found in tenant/branch scope.');
  return rows[0];
}

/**
 * Enforces ACTIVE status, valid non-expired subscription (`expiry_date >= businessDate`),
 * and member_id OR normalized last-10 phone blacklist blocking (U26-B02, U26-B03).
 */
export async function assertQrMemberEligibleTx(
  manager: EntityManager,
  libraryId: string,
  member: ManagerQrMemberDbRow,
  businessDate: string,
): Promise<void> {
  if (member.status !== 'ACTIVE') {
    throw new ManagerAttendanceQrScannerConflictException(`Member status is ${member.status}; check-in denied`);
  }
  if (member.expiry_date && member.expiry_date.slice(0, 10) < businessDate) {
    throw new ManagerAttendanceQrScannerConflictException('Member subscription has expired; renewal required before check-in.');
  }
  const phoneDigits = String(member.phone ?? '').replace(/\D/g, '').slice(-10);
  const blRows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_blacklist_entries bl
      WHERE bl.library_id = $1::uuid AND bl.status::text = 'BLACKLISTED' AND bl.deleted_at IS NULL
        AND (bl.ban_valid_until IS NULL OR bl.ban_valid_until >= $4::date)
        AND (bl.ban_scope::text = 'NETWORK_WIDE' OR bl.branch_id = $2::uuid)
        AND (bl.member_id = $3::uuid OR ($5::text <> '' AND RIGHT(REGEXP_REPLACE(COALESCE(bl.phone, ''), '\\D', '', 'g'), 10) = $5::text))
      LIMIT 1`,
    [libraryId, member.branch_id, member.id, businessDate, phoneDigits.length >= 7 ? phoneDigits : ''],
  )) as Array<{ id: string }>;
  if (blRows.length > 0) {
    throw new ManagerAttendanceQrScannerConflictException('Member is actively blacklisted; check-in denied');
  }
}

/**
 * Throws JSON-encoded `[EARLY_SHIFT_JSON]{...}` 409 conflict when scanning before shift grace (night-shift safe, zero pipe injection) (U26-B06, U26-B10).
 */
export function assertNotEarlyShift(
  member: ManagerQrMemberDbRow,
  clock: ManagerQrScannerClock,
  shiftWindow: string | null,
): void {
  const earlyMinutes = computeEarlyShiftMinutes(
    clock.businessMinutes,
    member.shift_start_time,
    member.shift_end_time,
    MANAGER_QR_SCANNER_EARLY_GRACE_MINUTES,
  );
  if (earlyMinutes <= 0) return;
  const hoursEarly = Math.round((earlyMinutes / 60) * 10) / 10;
  const payload = JSON.stringify({
    studentName: member.name,
    smartId: member.member_code,
    shiftName: member.shift_name ?? 'Assigned Shift',
    shiftWindow: shiftWindow ?? member.shift_start_time ?? '',
    currentTimeStr: clock.businessTime,
    hoursEarly,
  });
  throw new ManagerAttendanceQrScannerConflictException(`[EARLY_SHIFT_JSON]${payload}`);
}

/** Resolves the active shift for a multi-shift member (open check-in first, then in-window additional shift). */
export async function resolveQrMemberActiveShiftTx(
  manager: EntityManager,
  libraryId: string,
  member: ManagerQrMemberDbRow,
  clock: ManagerQrScannerClock,
): Promise<ManagerQrMemberDbRow> {
  const extraIds = Array.isArray(member.additional_shift_ids) ? member.additional_shift_ids.filter(Boolean) : [];
  if (extraIds.length === 0) return member;
  const allIds = [...new Set([member.shift_id, ...extraIds].filter((v): v is string => Boolean(v)))];
  if (allIds.length <= 1) return member;
  const openRows = (await manager.query(
    `SELECT shift_id::text AS shift_id FROM public.manager_member_attendances
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
        AND attendance_date = $4::date AND shift_id = ANY($5::uuid[])
        AND in_time IS NOT NULL AND out_time IS NULL AND deleted_at IS NULL
      ORDER BY updated_at DESC LIMIT 1`,
    [libraryId, member.branch_id, member.id, clock.businessDate, allIds],
  )) as Array<{ shift_id: string }>;
  const doneRows = (await manager.query(
    `SELECT shift_id::text AS shift_id FROM public.manager_member_attendances
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
        AND attendance_date = $4::date AND shift_id = ANY($5::uuid[])
        AND out_time IS NOT NULL AND deleted_at IS NULL`,
    [libraryId, member.branch_id, member.id, clock.businessDate, allIds],
  )) as Array<{ shift_id: string }>;
  const doneSet = new Set(doneRows.map((r) => r.shift_id));
  let chosenId: string | null = openRows[0]?.shift_id ?? null;
  if (!chosenId && (!member.shift_id || doneSet.has(member.shift_id))) {
    const shiftRows = (await manager.query(
      `SELECT id::text AS id, name, start_time, end_time FROM public.admin_shifts
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = ANY($3::uuid[]) AND deleted_at IS NULL
        ORDER BY start_time ASC, id ASC`,
      [libraryId, member.branch_id, allIds],
    )) as Array<{ id: string; name: string; start_time: string | null; end_time: string | null }>;
    const remaining = shiftRows.filter((s) => !doneSet.has(s.id));
    const inWindow = remaining.find((s) => {
      const start = parseShiftMinutes(s.start_time);
      const end = parseShiftMinutes(s.end_time);
      if (start === null || end === null) return false;
      return end >= start ? clock.businessMinutes >= start - 30 && clock.businessMinutes <= end : clock.businessMinutes >= start - 30 || clock.businessMinutes <= end;
    });
    const picked = inWindow ?? remaining[0];
    if (picked) {
      return { ...member, shift_id: picked.id, shift_name: picked.name, shift_start_time: picked.start_time, shift_end_time: picked.end_time };
    }
  }
  if (chosenId && chosenId !== member.shift_id) {
    const rows = (await manager.query(
      `SELECT id::text AS id, name, start_time, end_time FROM public.admin_shifts
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, member.branch_id, chosenId],
    )) as Array<{ id: string; name: string; start_time: string | null; end_time: string | null }>;
    if (rows[0]) {
      return { ...member, shift_id: rows[0].id, shift_name: rows[0].name, shift_start_time: rows[0].start_time, shift_end_time: rows[0].end_time };
    }
  }
  return member;
}
