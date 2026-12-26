// RESPONSIBILITY: Parameterized read-only SQL queries for public.admin_complaints with anonymous privacy protection.
// FLOW: AdminCommunicationComplaintsRepository -> read.repository.ts -> PostgreSQL (admin_complaints, branches)

import { escapeLikePattern, mapAdminComplaintRow } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-mappers/admin-communication-complaints.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminCommunicationComplaintDomain } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-domain/admin-communication-complaints.domain.js';
import type {
  AdminComplaintListFilter,
  AdminComplaintSqlRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-types/admin-communication-complaints.types.js';

const UUID_REGEX = `^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`;
const RESOLVED_BY_EXPR = `COALESCE(
  (SELECT NULLIF(BTRIM(st.name), '') FROM public.admin_staff st
    WHERE st.library_id = c.library_id AND st.deleted_at IS NULL AND c.resolved_by ~* '${UUID_REGEX}'
      AND (st.id::text = c.resolved_by OR st.master_user_id::text = c.resolved_by) LIMIT 1),
  (SELECT NULLIF(BTRIM(u.display_name), '') FROM public.users u
    WHERE u.deleted_at IS NULL AND c.resolved_by ~* '${UUID_REGEX}' AND u.id::text = c.resolved_by LIMIT 1),
  c.resolved_by) AS resolved_by`;

const LIST_SELECT_SQL = `SELECT c.*, b.name AS branch_name, ${RESOLVED_BY_EXPR}
  FROM public.admin_complaints c
  LEFT JOIN public.branches b ON b.id = c.branch_id AND b.library_id = c.library_id AND b.deleted_at IS NULL
 WHERE c.library_id = $1::uuid AND c.deleted_at IS NULL`;

const BY_ID_FOR_UPDATE_SQL = `SELECT c.*,
  (SELECT b.name FROM public.branches b WHERE b.id = c.branch_id AND b.library_id = c.library_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name
  FROM public.admin_complaints c
 WHERE c.library_id = $1::uuid AND c.id = $2::uuid AND ($3::uuid IS NULL OR c.branch_id = $3::uuid) AND c.deleted_at IS NULL
 FOR UPDATE OF c`;

export async function listAdminComplaints(
  manager: EntityManager,
  filter: AdminComplaintListFilter,
): Promise<{ items: AdminCommunicationComplaintDomain[]; total: number }> {
  const params: unknown[] = [filter.libraryId];
  let filterSql = '';
  if (filter.branchId) {
    params.push(filter.branchId);
    filterSql += ` AND c.branch_id = $${params.length}::uuid`;
  }
  if (filter.status) {
    params.push(filter.status);
    filterSql += ` AND c.status = $${params.length}::public.admin_complaints_status_enum`;
  }
  if (filter.priority) {
    params.push(filter.priority);
    filterSql += ` AND c.priority = $${params.length}::public.admin_complaints_priority_enum`;
  }
  if (filter.escalated !== undefined) {
    params.push(filter.escalated);
    filterSql += ` AND c.is_escalated_to_hq = $${params.length}`;
  }
  if (filter.search) {
    params.push(`%${escapeLikePattern(filter.search)}%`);
    const idx = `$${params.length}`;
    filterSql += ` AND (c.id::text ILIKE ${idx} ESCAPE '\\' OR c.subject ILIKE ${idx} ESCAPE '\\' OR c.description ILIKE ${idx} ESCAPE '\\' OR COALESCE(c.seat_number, '') ILIKE ${idx} ESCAPE '\\' OR COALESCE(b.name, '') ILIKE ${idx} ESCAPE '\\' OR (c.anonymous AND 'anonymous' ILIKE ${idx} ESCAPE '\\') OR (NOT c.anonymous AND (COALESCE(c.student_name, '') ILIKE ${idx} ESCAPE '\\' OR COALESCE(c.student_phone, '') ILIKE ${idx} ESCAPE '\\')))`;
  }

  const safePage = Number.isSafeInteger(filter.page) && filter.page >= 1 ? filter.page : 1;
  const safeLimit = Number.isSafeInteger(filter.limit) ? Math.min(100, Math.max(1, filter.limit)) : 50;
  const offset = (safePage - 1) * safeLimit;

  const countRows = (await manager.query(
    `SELECT COUNT(*)::int AS total
       FROM public.admin_complaints c
       LEFT JOIN public.branches b ON b.id = c.branch_id AND b.library_id = c.library_id AND b.deleted_at IS NULL
      WHERE c.library_id = $1::uuid AND c.deleted_at IS NULL${filterSql}`,
    params,
  )) as Array<{ total?: number }>;
  const total = Number(countRows[0]?.total ?? 0);

  const rows = (await manager.query(
    `${LIST_SELECT_SQL}${filterSql} ORDER BY c.created_at DESC, c.id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, safeLimit, offset],
  )) as AdminComplaintSqlRow[];
  return { items: rows.map(mapAdminComplaintRow), total };
}

export async function getAdminComplaintByIdForUpdate(
  manager: EntityManager,
  libraryId: string,
  id: string,
  branchId?: string,
): Promise<AdminCommunicationComplaintDomain | null> {
  const rows = (await manager.query(BY_ID_FOR_UPDATE_SQL, [libraryId, id, branchId ?? null])) as AdminComplaintSqlRow[];
  return rows[0] ? mapAdminComplaintRow(rows[0]) : null;
}

export async function checkComplaintBranchOwnership(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
    [branchId, libraryId],
  )) as Array<{ ok: number }>;
  return rows.length > 0;
}

export async function checkComplaintMemberOwnership(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT 1 AS ok FROM public.admin_members WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL LIMIT 1`,
    [libraryId, branchId, memberId],
  )) as Array<{ ok: number }>;
  return rows.length > 0;
}
