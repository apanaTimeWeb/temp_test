// RESPONSIBILITY: Parameterized tenant-date and branch-scoped SQL builders and shift resolver for seats-matrix (Rule 75).
// FLOW: ManagerSeatsMatrixRepositoryBase -> manager-seats-matrix-base-sql.helper.ts

import {
  ManagerSeatsMatrixConflictException,
  ManagerSeatsMatrixForbiddenException,
  ManagerSeatsMatrixNotFoundException,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-exceptions/manager-seats-matrix.exceptions.js';

import type { EntityManager } from 'typeorm';

export async function assertMemberEligibleForSeatAllocationTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  member: { id: string; status?: string; phone?: string | null; expiry_date?: string | null },
  businessDate: string,
): Promise<void> {
  if (member.status && member.status !== 'ACTIVE') {
    throw new ManagerSeatsMatrixConflictException('Only ACTIVE members can be allocated a seat');
  }
  const digits = (member.phone ?? '').replace(/\D/g, '').slice(-10);
  const blRows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_blacklist_entries bl
      WHERE bl.library_id = $1::uuid AND bl.status::text = 'BLACKLISTED' AND bl.deleted_at IS NULL
        AND (bl.ban_valid_until IS NULL OR bl.ban_valid_until >= $5::date)
        AND (bl.ban_scope::text = 'NETWORK_WIDE' OR bl.branch_id = $3::uuid)
        AND (bl.member_id = $2::uuid OR ($4::text <> '' AND LENGTH($4::text) >= 7 AND RIGHT(REGEXP_REPLACE(COALESCE(bl.phone, ''), '\\D', '', 'g'), 10) = $4::text))
      LIMIT 1`,
    [libraryId, member.id, branchId, digits, businessDate],
  )) as Array<{ id: string }>;
  if (blRows.length > 0) throw new ManagerSeatsMatrixConflictException('Blacklisted member cannot be allocated a seat');
  if (member.expiry_date && /^\d{4}-\d{2}-\d{2}/.test(member.expiry_date) && member.expiry_date.slice(0, 10) < businessDate) {
    throw new ManagerSeatsMatrixConflictException('Member subscription has expired; renew before allocating a seat');
  }
  const subRows = (await manager.query(
    `SELECT EXISTS (SELECT 1 FROM public.manager_member_subscriptions s WHERE s.library_id = $1::uuid AND s.branch_id = $2::uuid AND s.member_id = $3::uuid AND s.deleted_at IS NULL) AS "hasAny",
            EXISTS (SELECT 1 FROM public.manager_member_subscriptions s WHERE s.library_id = $1::uuid AND s.branch_id = $2::uuid AND s.member_id = $3::uuid AND s.deleted_at IS NULL AND s.status = 'ACTIVE'::public.manager_member_subscriptions_status_enum AND s.end_date >= $4::date) AS "hasActive"`,
    [libraryId, branchId, member.id, businessDate],
  )) as Array<{ hasAny?: boolean; hasActive?: boolean }>;
  if (subRows[0]?.hasAny && !subRows[0]?.hasActive) {
    throw new ManagerSeatsMatrixConflictException('Member has no active non-expired subscription; renew before allocating a seat');
  }
}

export function computeRemainingPlanDays(expiryDate: string | null | undefined, businessDate: string): number {
  if (!expiryDate || !/^\d{4}-\d{2}-\d{2}/.test(expiryDate) || !/^\d{4}-\d{2}-\d{2}/.test(businessDate)) return 0;
  const expMs = Date.parse(`${expiryDate.slice(0, 10)}T00:00:00Z`);
  const curMs = Date.parse(`${businessDate.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(expMs) || !Number.isFinite(curMs)) return 0;
  return Math.max(0, Math.round((expMs - curMs) / 86_400_000));
}

export const buildSqlQuery1 = (where: string, dateIdx: number, limitIdx?: number, offsetIdx?: number): string => {
  const seatFilter = limitIdx && offsetIdx
    ? `s.id IN (SELECT s2.id FROM public.admin_seats s2 WHERE ${where.replaceAll(/\bs\./g, 's2.')}
        ORDER BY
          CASE WHEN s2.seat_code ~ '[0-9]+$' THEN REGEXP_REPLACE(s2.seat_code, '[0-9]+$', '') ELSE s2.seat_code END ASC,
          CASE WHEN s2.seat_code ~ '[0-9]+$' THEN NULLIF(REGEXP_REPLACE(s2.seat_code, '^.*[^0-9]', ''), '')::numeric ELSE NULL END ASC NULLS LAST,
          s2.seat_code ASC, s2.id ASC LIMIT $${limitIdx} OFFSET $${offsetIdx})`
    : where;
  return `SELECT s.id AS uuid, s.seat_code, s.status, s.zone_label, COALESCE(s.socket_available, false) AS socket_available, s.maintenance_note,
          COALESCE(m.shift_id, s.shift_id)::text AS shift_id, m.additional_shift_ids AS additional_shift_ids,
          m.name AS student_name, m.gender AS student_gender, m.member_code AS smart_id, sh.name AS shift_name, m.expiry_date::text AS expiry_date,
          (m.expiry_date IS NOT NULL AND m.expiry_date BETWEEN $${dateIdx}::date AND ($${dateIdx}::date + INTERVAL '3 days')::date) AS is_expiring
     FROM public.admin_seats s
     LEFT JOIN public.admin_members m ON m.library_id = s.library_id AND m.branch_id = s.branch_id AND m.seat_id = s.id AND m.deleted_at IS NULL AND m.status = 'ACTIVE'::public.admin_members_status_enum
     LEFT JOIN public.admin_shifts sh ON sh.id = COALESCE(m.shift_id, s.shift_id) AND sh.library_id = s.library_id AND sh.branch_id = s.branch_id AND sh.deleted_at IS NULL
    WHERE ${seatFilter}
    ORDER BY
      CASE WHEN s.seat_code ~ '[0-9]+$' THEN REGEXP_REPLACE(s.seat_code, '[0-9]+$', '') ELSE s.seat_code END ASC,
      CASE WHEN s.seat_code ~ '[0-9]+$' THEN NULLIF(REGEXP_REPLACE(s.seat_code, '^.*[^0-9]', ''), '')::numeric ELSE NULL END ASC NULLS LAST,
      s.seat_code ASC, s.id ASC, sh.start_time ASC NULLS LAST, m.name ASC NULLS LAST`;
};

export const buildSqlQuery2 = (where: string, dateIdx: number, limitIdx: number, offsetIdx: number): string =>
  `SELECT m.id, m.name AS student_name, m.member_code AS smart_id, s.seat_code AS seat_no,
          COALESCE((
            SELECT STRING_AGG(sh2.name, ' + ' ORDER BY sh2.start_time ASC, sh2.name ASC)
              FROM public.admin_shifts sh2
             WHERE sh2.library_id = m.library_id AND sh2.branch_id = m.branch_id AND sh2.deleted_at IS NULL
               AND (sh2.id = m.shift_id OR sh2.id = ANY(COALESCE(m.additional_shift_ids, '{}'::uuid[])))
          ), sh.name, '') AS shift_name, lk.locker_code AS locker_no,
          COALESCE(m.join_date, $${dateIdx}::date)::text AS valid_from, m.expiry_date::text AS valid_till, GREATEST(0, COALESCE((m.expiry_date - $${dateIdx}::date)::int, 0)) AS days_left, m.status AS member_status
     FROM public.admin_members m
     JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
     LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
     LEFT JOIN public.admin_lockers lk ON lk.id = m.locker_id AND lk.library_id = m.library_id AND lk.branch_id = m.branch_id AND lk.deleted_at IS NULL
    WHERE ${where}
    ORDER BY
      CASE WHEN s.seat_code ~ '[0-9]+$' THEN REGEXP_REPLACE(s.seat_code, '[0-9]+$', '') ELSE s.seat_code END ASC,
      CASE WHEN s.seat_code ~ '[0-9]+$' THEN NULLIF(REGEXP_REPLACE(s.seat_code, '^.*[^0-9]', ''), '')::numeric ELSE NULL END ASC NULLS LAST,
      s.seat_code ASC, m.id ASC
    LIMIT $${limitIdx} OFFSET $${offsetIdx}`;

export async function resolveBranchShiftForAllocation(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  dtoShiftId: string | undefined,
  memberShiftId: string | null,
  shiftName: string | undefined,
): Promise<string | null> {
  if (dtoShiftId) {
    const check = (await manager.query(
      `SELECT id, branch_id, active FROM public.admin_shifts WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, dtoShiftId],
    )) as Array<{ id: string; branch_id: string; active?: boolean }>;
    if (!check[0]) throw new ManagerSeatsMatrixNotFoundException('Shift not found');
    if (check[0].branch_id !== branchId) throw new ManagerSeatsMatrixForbiddenException('Shift belongs to a different branch');
    if (check[0].active === false) throw new ManagerSeatsMatrixNotFoundException('Shift is inactive');
    return dtoShiftId;
  }
  const cleanName = shiftName?.trim();
  if (cleanName) {
    const shiftRows = (await manager.query(
      `SELECT id FROM public.admin_shifts WHERE library_id = $1::uuid AND branch_id = $2::uuid AND LOWER(name) = LOWER($3) AND active = true AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`,
      [libraryId, branchId, cleanName],
    )) as Array<{ id: string }>;
    if (!shiftRows[0]?.id) {
      throw new ManagerSeatsMatrixNotFoundException(`Active shift "${cleanName}" not found in branch`);
    }
    return shiftRows[0].id;
  }
  return memberShiftId ?? null;
}
