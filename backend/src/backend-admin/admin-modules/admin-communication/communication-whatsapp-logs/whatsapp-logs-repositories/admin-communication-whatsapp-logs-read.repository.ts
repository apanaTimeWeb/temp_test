// RESPONSIBILITY: Parameterized read-only SQL queries for public.admin_whatsapp_logs with tenant-tz date filters and LIKE escaping.
// FLOW: AdminCommunicationWhatsappLogsRepository -> read.repository.ts -> PostgreSQL (admin_whatsapp_logs, branches, admin_members, libraries)

import { ADMIN_WA_LOGS_DEFAULT_TIMEZONE } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-constants/admin-communication-whatsapp-logs.constants.js';
import {
  escapeLikePattern,
  mapAdminWhatsappLogRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-mappers/admin-communication-whatsapp-logs.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminCommunicationWhatsappLogDomain,
  AdminCommunicationWhatsappLogsSummaryDomain,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-domain/admin-communication-whatsapp-logs.domain.js';
import type {
  AdminWhatsappLogListFilter,
  AdminWhatsappLogSqlRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-types/admin-communication-whatsapp-logs.types.js';

const BY_ID_FOR_UPDATE_SQL = `SELECT l.*,
  (SELECT b.name FROM public.branches b WHERE b.id = l.branch_id AND b.library_id = l.library_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name,
  (SELECT m.name FROM public.admin_members m WHERE m.id = l.member_id AND m.library_id = l.library_id AND m.branch_id = l.branch_id AND m.deleted_at IS NULL LIMIT 1) AS student_name
  FROM public.admin_whatsapp_logs l
 WHERE l.library_id = $1::uuid AND l.id = $2::uuid AND ($3::uuid IS NULL OR l.branch_id = $3::uuid) AND l.deleted_at IS NULL
 FOR UPDATE OF l`;

export async function listAdminWhatsappLogs(
  manager: EntityManager,
  filter: AdminWhatsappLogListFilter,
): Promise<{ items: AdminCommunicationWhatsappLogDomain[]; total: number }> {
  const params: unknown[] = [filter.libraryId, ADMIN_WA_LOGS_DEFAULT_TIMEZONE];
  let whereSql = ` WHERE l.library_id = $1::uuid AND l.deleted_at IS NULL`;
  if (filter.branchId) {
    params.push(filter.branchId);
    whereSql += ` AND l.branch_id = $${params.length}::uuid`;
  }
  if (filter.status) {
    params.push(filter.status);
    whereSql += ` AND l.status = $${params.length}::public.admin_whatsapp_logs_status_enum`;
  }
  if (filter.messageType) {
    params.push(filter.messageType);
    whereSql += ` AND LOWER(COALESCE(l.message_type, '')) = LOWER($${params.length})`;
  }
  if (filter.dispatchMode) {
    params.push(filter.dispatchMode);
    whereSql += ` AND LOWER(COALESCE(l.dispatch_mode, '')) = LOWER($${params.length})`;
  }
  if (filter.dateFrom) {
    params.push(filter.dateFrom);
    whereSql += ` AND (l.created_at AT TIME ZONE tenant_tz.tz)::date >= $${params.length}::date`;
  }
  if (filter.dateTo) {
    params.push(filter.dateTo);
    whereSql += ` AND (l.created_at AT TIME ZONE tenant_tz.tz)::date <= $${params.length}::date`;
  }
  if (filter.search) {
    params.push(`%${escapeLikePattern(filter.search)}%`);
    const idx = `$${params.length}`;
    whereSql += ` AND (l.recipient_phone ILIKE ${idx} ESCAPE '\\' OR COALESCE(l.message_content, '') ILIKE ${idx} ESCAPE '\\' OR COALESCE(l.message_type, '') ILIKE ${idx} ESCAPE '\\' OR COALESCE(m.name, '') ILIKE ${idx} ESCAPE '\\' OR COALESCE(b.name, '') ILIKE ${idx} ESCAPE '\\')`;
  }

  const joinSql = `
    CROSS JOIN tenant_tz
    LEFT JOIN public.branches b ON b.id = l.branch_id AND b.library_id = l.library_id AND b.deleted_at IS NULL
    LEFT JOIN public.admin_members m ON m.id = l.member_id AND m.library_id = l.library_id AND m.branch_id = l.branch_id AND m.deleted_at IS NULL
  `;

  const countRows = (await manager.query(
    `WITH tenant_tz AS (
       SELECT tz FROM (
         SELECT COALESCE(NULLIF(BTRIM(lib.timezone), ''), $2::text) AS tz, 0 AS prio
           FROM public.libraries lib WHERE lib.id = $1::uuid AND lib.deleted_at IS NULL
         UNION ALL
         SELECT $2::text AS tz, 1 AS prio
       ) t ORDER BY prio ASC LIMIT 1
     )
     SELECT COUNT(*)::text AS total FROM public.admin_whatsapp_logs l${joinSql}${whereSql}`,
    params,
  )) as Array<{ total?: string }>;
  const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

  const safeLimit = Math.min(Math.max(1, Math.trunc(filter.limit)), 100);
  const offset = (Math.max(1, Math.trunc(filter.page)) - 1) * safeLimit;
  const dataParams = [...params, safeLimit, offset];
  const rows = (await manager.query(
    `WITH tenant_tz AS (
       SELECT tz FROM (
         SELECT COALESCE(NULLIF(BTRIM(lib.timezone), ''), $2::text) AS tz, 0 AS prio
           FROM public.libraries lib WHERE lib.id = $1::uuid AND lib.deleted_at IS NULL
         UNION ALL
         SELECT $2::text AS tz, 1 AS prio
       ) t ORDER BY prio ASC LIMIT 1
     )
     SELECT l.*, b.name AS branch_name, m.name AS student_name
       FROM public.admin_whatsapp_logs l${joinSql}${whereSql}
      ORDER BY l.created_at DESC, l.id DESC
      LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams,
  )) as AdminWhatsappLogSqlRow[];
  return { items: rows.map(mapAdminWhatsappLogRow), total };
}

export async function getAdminWhatsappLogByIdForUpdate(
  manager: EntityManager,
  libraryId: string,
  id: string,
  branchId?: string,
): Promise<AdminCommunicationWhatsappLogDomain | null> {
  const rows = (await manager.query(BY_ID_FOR_UPDATE_SQL, [libraryId, id, branchId ?? null])) as AdminWhatsappLogSqlRow[];
  return rows[0] ? mapAdminWhatsappLogRow(rows[0]) : null;
}

export async function checkWhatsappLogBranchOwnership(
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

export async function checkWhatsappLogMemberOwnership(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT 1 AS ok FROM public.admin_members WHERE id = $1::uuid AND library_id = $2::uuid AND branch_id = $3::uuid AND deleted_at IS NULL LIMIT 1`,
    [memberId, libraryId, branchId],
  )) as Array<{ ok: number }>;
  return rows.length > 0;
}

export async function checkWhatsappLogTemplateOwnership(
  manager: EntityManager,
  libraryId: string,
  templateId: string,
): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT 1 AS ok FROM public.admin_whatsapp_templates WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
    [templateId, libraryId],
  )) as Array<{ ok: number }>;
  return rows.length > 0;
}

export async function getAdminWhatsappLogsSummary(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
): Promise<AdminCommunicationWhatsappLogsSummaryDomain> {
  const params: unknown[] = [libraryId];
  let whereSql = ` WHERE l.library_id = $1::uuid AND l.deleted_at IS NULL`;
  if (branchId) {
    params.push(branchId);
    whereSql += ` AND l.branch_id = $${params.length}::uuid`;
  }
  const rows = (await manager.query(
    `SELECT
       COUNT(*)::int AS total,
       COUNT(*) FILTER (WHERE l.status::text IN ('DELIVERED', 'READ'))::int AS delivered,
       COUNT(*) FILTER (WHERE l.status::text IN ('QUEUED', 'SENT'))::int AS in_transit,
       COUNT(*) FILTER (WHERE l.status::text = 'FAILED')::int AS failed
     FROM public.admin_whatsapp_logs l${whereSql}`,
    params,
  )) as Array<{ total?: number | string; delivered?: number | string; in_transit?: number | string; failed?: number | string }>;
  const row = rows[0];
  return {
    total: Number(row?.total ?? 0) || 0,
    delivered: Number(row?.delivered ?? 0) || 0,
    inTransit: Number(row?.in_transit ?? 0) || 0,
    failed: Number(row?.failed ?? 0) || 0,
  };
}

export async function findDefaultWhatsappLogBranchId(
  manager: EntityManager,
  libraryId: string,
): Promise<string | null> {
  const rows = (await manager.query(
    `SELECT id::text AS id FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`,
    [libraryId],
  )) as Array<{ id?: string }>;
  return rows[0]?.id ?? null;
}
