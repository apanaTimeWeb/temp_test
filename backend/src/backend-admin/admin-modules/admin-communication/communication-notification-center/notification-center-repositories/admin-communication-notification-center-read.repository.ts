// RESPONSIBILITY: Parameterized read-only SQL queries for public.admin_notifications with per-user read/dismiss isolation.
// FLOW: AdminCommunicationNotificationCenterRepository -> read.repository.ts -> PostgreSQL (admin_notifications, admin_notification_reads, branches)

import {
  escapeLikePattern,
  mapAdminNotificationRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-mappers/admin-communication-notification-center.mapper.js';
import { AdminNotificationPriority } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-repositories/admin-communication-notification-center-notification.entity.js';

import type { EntityManager } from 'typeorm';
import type { AdminCommunicationNotificationDomain } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-domain/admin-communication-notification-center.domain.js';
import type {
  AdminNotificationListFilter,
  AdminNotificationSqlRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-types/admin-communication-notification-center.types.js';

const ADMIN_ROLE_PREDICATE = `COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["ADMIN"]'::jsonb`;
const BRANCH_NAME_EXPR = `CASE WHEN n.branch_id IS NULL THEN 'All Branches' WHEN b.name IS NOT NULL THEN b.name ELSE 'Archived Branch' END AS branch_name`;
const NOTIFICATION_COLUMNS = `n.id, n.library_id, n.branch_id, n.title, n.message, n.category, n.priority, n.icon, n.action_link, n.created_at, n.updated_at`;

const BY_ID_FOR_UPDATE_SQL = `SELECT n.*,
  CASE WHEN n.branch_id IS NULL THEN 'All Branches' ELSE COALESCE((SELECT b.name FROM public.branches b WHERE b.id = n.branch_id AND b.library_id = n.library_id AND b.deleted_at IS NULL LIMIT 1), 'Archived Branch') END AS branch_name
  FROM public.admin_notifications n
 WHERE n.library_id = $1::uuid AND n.id = $2::uuid AND ($3::uuid IS NULL OR n.branch_id = $3::uuid OR n.branch_id IS NULL) AND n.deleted_at IS NULL AND ${ADMIN_ROLE_PREDICATE}
 FOR UPDATE OF n`;

const BY_ID_FOR_UPDATE_USER_SQL = `SELECT ${NOTIFICATION_COLUMNS}, COALESCE(nr.is_read, n.is_read) AS is_read,
  CASE WHEN n.branch_id IS NULL THEN 'All Branches' ELSE COALESCE((SELECT b.name FROM public.branches b WHERE b.id = n.branch_id AND b.library_id = n.library_id AND b.deleted_at IS NULL LIMIT 1), 'Archived Branch') END AS branch_name
  FROM public.admin_notifications n
  LEFT JOIN public.admin_notification_reads nr ON nr.notification_id = n.id AND nr.user_id = $4::uuid
 WHERE n.library_id = $1::uuid AND n.id = $2::uuid AND ($3::uuid IS NULL OR n.branch_id = $3::uuid OR n.branch_id IS NULL)
   AND nr.dismissed_at IS NULL AND n.deleted_at IS NULL AND ${ADMIN_ROLE_PREDICATE}
 FOR UPDATE OF n`;

export async function listAdminNotifications(
  manager: EntityManager,
  filter: AdminNotificationListFilter,
): Promise<{ items: AdminCommunicationNotificationDomain[]; total: number; unreadCount: number }> {
  const params: unknown[] = [filter.libraryId];
  let userJoinSql = '';
  let isReadExpr = 'n.is_read';
  let selectCols = `n.*, ${BRANCH_NAME_EXPR}`;
  let whereSql = ` WHERE n.library_id = $1::uuid AND n.deleted_at IS NULL AND ${ADMIN_ROLE_PREDICATE}`;
  if (filter.userId) {
    params.push(filter.userId);
    userJoinSql = ` LEFT JOIN public.admin_notification_reads nr ON nr.notification_id = n.id AND nr.user_id = $${params.length}::uuid`;
    isReadExpr = 'COALESCE(nr.is_read, n.is_read)';
    selectCols = `${NOTIFICATION_COLUMNS}, ${isReadExpr} AS is_read, ${BRANCH_NAME_EXPR}`;
    whereSql += ` AND nr.dismissed_at IS NULL`;
  }
  if (filter.branchId) {
    params.push(filter.branchId);
    whereSql += ` AND (n.branch_id = $${params.length}::uuid OR n.branch_id IS NULL)`;
  }
  if (filter.category) {
    params.push(filter.category);
    whereSql += ` AND LOWER(n.category) = LOWER($${params.length})`;
  }
  if (filter.highOnly) {
    params.push([AdminNotificationPriority.HIGH, AdminNotificationPriority.URGENT]);
    whereSql += ` AND n.priority = ANY($${params.length}::public.admin_notifications_priority_enum[])`;
  } else if (filter.priority) {
    params.push(filter.priority);
    whereSql += ` AND n.priority = $${params.length}::public.admin_notifications_priority_enum`;
  }
  if (filter.unreadOnly) {
    whereSql += ` AND ${isReadExpr} = false`;
  }
  if (filter.search) {
    params.push(`%${escapeLikePattern(filter.search)}%`);
    const idx = `$${params.length}`;
    whereSql += ` AND (n.title ILIKE ${idx} ESCAPE '\\' OR n.message ILIKE ${idx} ESCAPE '\\' OR n.category ILIKE ${idx} ESCAPE '\\' OR COALESCE(b.name, '') ILIKE ${idx} ESCAPE '\\')`;
  }

  const fromSql = `FROM public.admin_notifications n${userJoinSql}
       LEFT JOIN public.branches b ON b.id = n.branch_id AND b.library_id = n.library_id AND b.deleted_at IS NULL`;
  const countRows = (await manager.query(`SELECT COUNT(*)::text AS total ${fromSql} ${whereSql}`, params)) as Array<{ total?: string }>;
  const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

  const safeLimit = Math.min(Math.max(1, Math.trunc(filter.limit)), 100);
  const offset = (Math.max(1, Math.trunc(filter.page)) - 1) * safeLimit;
  const dataParams = [...params, safeLimit, offset];
  const rows = (await manager.query(
    `SELECT ${selectCols} ${fromSql} ${whereSql} ORDER BY n.created_at DESC, n.id DESC LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams,
  )) as AdminNotificationSqlRow[];

  const unreadParams: unknown[] = [filter.libraryId, filter.branchId ?? null];
  let unreadUserJoin = '';
  let unreadPred = 'n.is_read = false';
  if (filter.userId) {
    unreadParams.push(filter.userId);
    unreadUserJoin = ` LEFT JOIN public.admin_notification_reads nr ON nr.notification_id = n.id AND nr.user_id = $3::uuid`;
    unreadPred = `nr.dismissed_at IS NULL AND COALESCE(nr.is_read, n.is_read) = false`;
  }
  const unreadRows = (await manager.query(
    `SELECT COUNT(*)::int AS total FROM public.admin_notifications n${unreadUserJoin}
      WHERE n.library_id = $1::uuid AND ($2::uuid IS NULL OR n.branch_id = $2::uuid OR n.branch_id IS NULL)
        AND ${unreadPred} AND n.deleted_at IS NULL AND ${ADMIN_ROLE_PREDICATE}`,
    unreadParams,
  )) as Array<{ total?: number | string }>;
  return { items: rows.map(mapAdminNotificationRow), total, unreadCount: Number(unreadRows[0]?.total ?? 0) };
}

export async function getAdminNotificationByIdForUpdate(
  manager: EntityManager,
  libraryId: string,
  id: string,
  branchId?: string,
  userId?: string,
): Promise<AdminCommunicationNotificationDomain | null> {
  const rows = (userId
    ? await manager.query(BY_ID_FOR_UPDATE_USER_SQL, [libraryId, id, branchId ?? null, userId])
    : await manager.query(BY_ID_FOR_UPDATE_SQL, [libraryId, id, branchId ?? null])) as AdminNotificationSqlRow[];
  return rows[0] ? mapAdminNotificationRow(rows[0]) : null;
}

export async function checkNotificationBranchOwnership(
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
