// RESPONSIBILITY: Parameterized read-only SQL queries for public.admin_notices with tenant-tz activeOnly and LIKE escaping.
// FLOW: AdminCommunicationNoticesRepository -> read.repository.ts -> PostgreSQL (admin_notices, branches, libraries, admin_members)

import { ADMIN_COMMUNICATION_NOTICES_DEFAULT_TIMEZONE } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-constants/admin-communication-notices.constants.js';
import { escapeLikePattern, mapAdminNoticeRow } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-mappers/admin-communication-notices.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminCommunicationNoticeDomain } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-domain/admin-communication-notices.domain.js';
import type {
  AdminNoticeListFilter,
  AdminNoticeSqlRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-types/admin-communication-notices.types.js';

const LIST_SELECT_SQL = `SELECT n.*, b.name AS branch_name
  FROM public.admin_notices n
  LEFT JOIN public.branches b ON b.id = n.branch_id AND b.library_id = n.library_id AND b.deleted_at IS NULL
 WHERE n.library_id = $1::uuid AND n.deleted_at IS NULL AND COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["ADMIN"]'::jsonb`;

const BY_ID_FOR_UPDATE_SQL = `SELECT n.*,
  (SELECT b.name FROM public.branches b WHERE b.id = n.branch_id AND b.library_id = n.library_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name
  FROM public.admin_notices n
 WHERE n.library_id = $1::uuid AND n.id = $2::uuid AND ($3::uuid IS NULL OR n.branch_id = $3::uuid) AND n.deleted_at IS NULL AND COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["ADMIN"]'::jsonb
 FOR UPDATE OF n`;

export async function listAdminNotices(
  manager: EntityManager,
  filter: AdminNoticeListFilter,
): Promise<{ items: AdminCommunicationNoticeDomain[]; total: number }> {
  const params: unknown[] = [filter.libraryId];
  let filterSql = '';
  if (filter.branchId) {
    params.push(filter.branchId);
    filterSql += ` AND n.branch_id = $${params.length}::uuid`;
  }
  if (filter.priority) {
    params.push(filter.priority);
    filterSql += ` AND n.priority = $${params.length}::public.admin_notices_priority_enum`;
  }
  if (filter.activeOnly) {
    params.push(ADMIN_COMMUNICATION_NOTICES_DEFAULT_TIMEZONE);
    const tzParam = `$${params.length}::text`;
    filterSql += ` AND n.valid_till >= (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(BTRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), ${tzParam}))::date`;
  }
  if (filter.search) {
    params.push(`%${escapeLikePattern(filter.search)}%`);
    const p = `$${params.length}`;
    filterSql += ` AND (n.title ILIKE ${p} ESCAPE '\\' OR n.message ILIKE ${p} ESCAPE '\\' OR COALESCE(b.name, '') ILIKE ${p} ESCAPE '\\')`;
  }
  const safePage = Number.isSafeInteger(filter.page) && filter.page >= 1 ? filter.page : 1;
  const safeLimit = Number.isSafeInteger(filter.limit) ? Math.min(100, Math.max(1, filter.limit)) : 20;
  const offset = (safePage - 1) * safeLimit;

  const countRows = (await manager.query(
    `SELECT COUNT(*)::int AS total
       FROM public.admin_notices n
       LEFT JOIN public.branches b ON b.id = n.branch_id AND b.library_id = n.library_id AND b.deleted_at IS NULL
      WHERE n.library_id = $1::uuid AND n.deleted_at IS NULL AND COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["ADMIN"]'::jsonb${filterSql}`,
    params,
  )) as Array<{ total?: number }>;
  const total = Number(countRows[0]?.total ?? 0);

  const rows = (await manager.query(
    `${LIST_SELECT_SQL}${filterSql} ORDER BY n.created_at DESC, n.id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, safeLimit, offset],
  )) as AdminNoticeSqlRow[];
  return { items: rows.map(mapAdminNoticeRow), total };
}

export async function getAdminNoticeByIdForUpdate(
  manager: EntityManager,
  libraryId: string,
  id: string,
  branchId?: string,
): Promise<AdminCommunicationNoticeDomain | null> {
  const rows = (await manager.query(BY_ID_FOR_UPDATE_SQL, [libraryId, id, branchId ?? null])) as AdminNoticeSqlRow[];
  return rows[0] ? mapAdminNoticeRow(rows[0]) : null;
}

export async function checkNoticeBranchOwnership(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
    [branchId, libraryId],
  )) as Array<{ ok: number }>;
  return rows.length > 0;
}

export async function countActiveBranchRecipients(manager: EntityManager, libraryId: string, branchId: string): Promise<number> {
  const rows = (await manager.query(
    `SELECT COUNT(*)::int AS total
       FROM public.admin_members
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND status = 'ACTIVE'::public.admin_members_status_enum AND deleted_at IS NULL`,
    [libraryId, branchId],
  )) as Array<{ total?: number }>;
  return Number(rows[0]?.total ?? 0);
}
