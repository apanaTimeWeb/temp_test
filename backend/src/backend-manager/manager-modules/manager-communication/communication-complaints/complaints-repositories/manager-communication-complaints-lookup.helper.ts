// RESPONSIBILITY: Read-only lookup helpers (business date, branch check, member options) keeping read repo <= 200L (Rule 75).
// FLOW: ManagerCommunicationComplaintsReadRepository -> manager-communication-complaints-lookup.helper.ts -> PostgreSQL

import { MANAGER_COMPLAINTS_DEFAULT_TIMEZONE } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-constants/manager-communication-complaints.constants.js';

import type { EntityManager } from 'typeorm';
import type { ManagerComplaintMemberOption } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-types/manager-communication-complaints.types.js';

export async function resolveComplaintsTenantBusinessDate(
  manager: EntityManager,
  libraryId: string,
): Promise<string> {
  const rows = (await manager.query(
    `SELECT (NOW() AT TIME ZONE COALESCE(
       (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
       $2::text
     ))::date::text AS "businessDate"`,
    [libraryId, MANAGER_COMPLAINTS_DEFAULT_TIMEZONE],
  )) as Array<{ businessDate?: string }>;
  return (
    rows[0]?.businessDate ??
    new Intl.DateTimeFormat('en-CA', { timeZone: MANAGER_COMPLAINTS_DEFAULT_TIMEZONE }).format(new Date())
  );
}

export async function complaintsBranchBelongsToLibrary(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT 1 AS found FROM public.branches
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
    [libraryId, branchId],
  )) as Array<{ found: number }>;
  return rows.length > 0;
}

export async function listComplaintMemberOptionsHelper(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
  search?: string,
  limit?: number,
): Promise<ManagerComplaintMemberOption[]> {
  const params: unknown[] = [libraryId];
  let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL`;
  if (branchId) {
    params.push(branchId);
    where += ` AND m.branch_id = $${params.length}::uuid`;
  }
  const q = search?.trim();
  if (q) {
    params.push(`%${q.replace(/[%_\\]/g, '\\$&')}%`);
    where += ` AND (m.name ILIKE $${params.length} ESCAPE '\\' OR COALESCE(m.member_code, '') ILIKE $${params.length} ESCAPE '\\')`;
  }
  const boundedLimit = Math.min(100, Math.max(1, Number(limit ?? 50)));
  params.push(boundedLimit);
  return (await manager.query(
    `SELECT m.id::text AS id, m.member_code AS "memberCode", m.name,
            CASE
              WHEN m.phone IS NULL OR LENGTH(REGEXP_REPLACE(m.phone, '\\D', '', 'g')) < 4 THEN NULL
              ELSE '••••••' || RIGHT(REGEXP_REPLACE(m.phone, '\\D', '', 'g'), 4)
            END AS phone,
            s.seat_code AS "seatCode", sh.name AS "shiftName", m.status::text AS status
       FROM public.admin_members m
       LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
      WHERE ${where}
      ORDER BY m.name ASC, m.id ASC
      LIMIT $${params.length}::int`,
    params,
  )) as ManagerComplaintMemberOption[];
}
