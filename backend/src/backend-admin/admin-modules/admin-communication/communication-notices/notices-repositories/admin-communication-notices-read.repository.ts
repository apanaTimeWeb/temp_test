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

const READ_COUNT_EXPR = `(SELECT COUNT(*)::int FROM public.admin_notice_reads nr WHERE nr.notice_id = n.id AND nr.library_id = n.library_id) AS read_count`;

const LIST_SELECT_SQL = `SELECT n.*, CASE WHEN n.branch_id IS NULL THEN 'All Branches' WHEN b.name IS NOT NULL THEN b.name ELSE 'Archived Branch' END AS branch_name
  FROM public.admin_notices n
  LEFT JOIN public.branches b ON b.id = n.branch_id AND b.library_id = n.library_id AND b.deleted_at IS NULL
 WHERE n.library_id = $1::uuid AND n.deleted_at IS NULL AND COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["ADMIN"]'::jsonb`;

const BY_ID_FOR_UPDATE_SQL = `SELECT n.*,
  CASE WHEN n.branch_id IS NULL THEN 'All Branches' ELSE COALESCE((SELECT b.name FROM public.branches b WHERE b.id = n.branch_id AND b.library_id = n.library_id AND b.deleted_at IS NULL LIMIT 1), 'Archived Branch') END AS branch_name
  FROM public.admin_notices n
 WHERE n.library_id = $1::uuid AND n.id = $2::uuid AND ($3::uuid IS NULL OR n.branch_id = $3::uuid) AND n.deleted_at IS NULL AND COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["ADMIN"]'::jsonb
 FOR UPDATE OF n`;

export async function listAdminNotices(
  manager: EntityManager,
  filter: AdminNoticeListFilter,
): Promise<{ items: AdminCommunicationNoticeDomain[]; total: number }> {
  const params: unknown[] = [filter.libraryId];
  let filterSql = '';
  let activeTzParamIdx: number | null = null;
  if (filter.branchId) {
    params.push(filter.branchId);
    filterSql += ` AND (n.branch_id = $${params.length}::uuid OR n.branch_id IS NULL)`;
  }
  if (filter.priority) {
    params.push(filter.priority);
    filterSql += ` AND n.priority = $${params.length}::public.admin_notices_priority_enum`;
  }
  if (filter.activeOnly) {
    params.push(ADMIN_COMMUNICATION_NOTICES_DEFAULT_TIMEZONE);
    activeTzParamIdx = params.length;
    const tzParam = `$${activeTzParamIdx}::text`;
    filterSql += ` AND n.valid_till >= (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(BTRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), ${tzParam}))::date`;
  }
  if (filter.search) {
    params.push(`%${escapeLikePattern(filter.search)}%`);
    const p = `$${params.length}`;
    filterSql += ` AND (n.title ILIKE ${p} ESCAPE '\\' OR n.message ILIKE ${p} ESCAPE '\\' OR COALESCE(n.created_by_name, '') ILIKE ${p} ESCAPE '\\' OR COALESCE(b.name, CASE WHEN n.branch_id IS NULL THEN 'All Branches' ELSE '' END) ILIKE ${p} ESCAPE '\\')`;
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

  const dataParams = [...params];
  let statusTzIdx = activeTzParamIdx;
  if (statusTzIdx === null) {
    dataParams.push(ADMIN_COMMUNICATION_NOTICES_DEFAULT_TIMEZONE);
    statusTzIdx = dataParams.length;
  }
  const statusExpr = `CASE WHEN n.valid_till >= (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(BTRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), $${statusTzIdx}::text))::date THEN 'ACTIVE' ELSE 'EXPIRED' END AS status`;
  const dataSelectSql = LIST_SELECT_SQL.replace('SELECT n.*,', `SELECT n.*, ${statusExpr}, ${READ_COUNT_EXPR},`);

  const rows = (await manager.query(
    `${dataSelectSql}${filterSql} ORDER BY n.is_pinned DESC, n.created_at DESC, n.id DESC LIMIT $${dataParams.length + 1} OFFSET $${dataParams.length + 2}`,
    [...dataParams, safeLimit, offset],
  )) as AdminNoticeSqlRow[];
  return { items: rows.map(mapAdminNoticeRow), total };
}

export async function getAdminNoticeById(
  manager: EntityManager,
  libraryId: string,
  id: string,
  branchId?: string,
): Promise<AdminCommunicationNoticeDomain | null> {
  const statusExpr = `CASE WHEN n.valid_till >= (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(BTRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), $4::text))::date THEN 'ACTIVE' ELSE 'EXPIRED' END AS status`;
  const sql = `${LIST_SELECT_SQL.replace('SELECT n.*,', `SELECT n.*, ${statusExpr}, ${READ_COUNT_EXPR},`)} AND n.id = $2::uuid AND ($3::uuid IS NULL OR n.branch_id = $3::uuid OR n.branch_id IS NULL) LIMIT 1`;
  const rows = (await manager.query(sql, [libraryId, id, branchId ?? null, ADMIN_COMMUNICATION_NOTICES_DEFAULT_TIMEZONE])) as AdminNoticeSqlRow[];
  return rows[0] ? mapAdminNoticeRow(rows[0]) : null;
}

export async function getSecondsSinceLastNoticeBroadcast(
  manager: EntityManager,
  libraryId: string,
  id: string,
  operation: string,
): Promise<number | null> {
  const rows = (await manager.query(
    `SELECT EXTRACT(EPOCH FROM (clock_timestamp() - MAX(occurred_at)))::int AS elapsed_seconds
       FROM public.audit_logs
      WHERE library_id = $1::uuid
        AND resource_type = 'admin_notice'
        AND resource_id = $2::text
        AND operation = $3::text`,
    [libraryId, id, operation],
  )) as Array<{ elapsed_seconds?: number | null }>;
  const raw = rows[0]?.elapsed_seconds;
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : null;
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

export async function getNoticeTenantBusinessDate(manager: EntityManager, libraryId: string): Promise<string> {
  const rows = (await manager.query(
    `SELECT (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(BTRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), $2::text))::date::text AS business_date`,
    [libraryId, ADMIN_COMMUNICATION_NOTICES_DEFAULT_TIMEZONE],
  )) as Array<{ business_date?: string }>;
  return String(rows[0]?.business_date ?? '').slice(0, 10);
}

export async function countActiveBranchRecipients(manager: EntityManager, libraryId: string, branchId: string | null): Promise<number> {
  if (!branchId) {
    const rows = (await manager.query(
      `SELECT COUNT(*)::int AS total
         FROM public.admin_members m
         INNER JOIN public.branches b
           ON b.id = m.branch_id AND b.library_id = m.library_id AND b.deleted_at IS NULL
        WHERE m.library_id = $1::uuid AND m.status = 'ACTIVE'::public.admin_members_status_enum AND m.deleted_at IS NULL`,
      [libraryId],
    )) as Array<{ total?: number }>;
    return Number(rows[0]?.total ?? 0);
  }
  const rows = (await manager.query(
    `SELECT COUNT(*)::int AS total
       FROM public.admin_members
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND status = 'ACTIVE'::public.admin_members_status_enum AND deleted_at IS NULL`,
    [libraryId, branchId],
  )) as Array<{ total?: number }>;
  return Number(rows[0]?.total ?? 0);
}
