// RESPONSIBILITY: Parameterized read-only SQL queries for public.admin_notifications with LIKE escaping and locking.
// FLOW: AdminCommunicationNotificationCenterRepository -> read.repository.ts -> PostgreSQL (admin_notifications, branches)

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

const BY_ID_FOR_UPDATE_SQL = `SELECT n.*,
  (SELECT b.name FROM public.branches b WHERE b.id = n.branch_id AND b.library_id = n.library_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name
  FROM public.admin_notifications n
 WHERE n.library_id = $1::uuid AND n.id = $2::uuid AND ($3::uuid IS NULL OR n.branch_id = $3::uuid) AND n.deleted_at IS NULL AND COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["ADMIN"]'::jsonb
 FOR UPDATE OF n`;

export async function listAdminNotifications(
  manager: EntityManager,
  filter: AdminNotificationListFilter,
): Promise<{ items: AdminCommunicationNotificationDomain[]; total: number }> {
  const params: unknown[] = [filter.libraryId];
  let whereSql = ` WHERE n.library_id = $1::uuid AND n.deleted_at IS NULL AND COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["ADMIN"]'::jsonb`;
  if (filter.branchId) {
    params.push(filter.branchId);
    whereSql += ` AND n.branch_id = $${params.length}::uuid`;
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
    whereSql += ` AND n.is_read = false`;
  }
  if (filter.search) {
    params.push(`%${escapeLikePattern(filter.search)}%`);
    const idx = `$${params.length}`;
    whereSql += ` AND (n.title ILIKE ${idx} ESCAPE '\\' OR n.message ILIKE ${idx} ESCAPE '\\' OR n.category ILIKE ${idx} ESCAPE '\\' OR COALESCE(b.name, '') ILIKE ${idx} ESCAPE '\\')`;
  }

  const countRows = (await manager.query(
    `SELECT COUNT(*)::text AS total
       FROM public.admin_notifications n
       LEFT JOIN public.branches b ON b.id = n.branch_id AND b.library_id = n.library_id AND b.deleted_at IS NULL
     ${whereSql}`,
    params,
  )) as Array<{ total?: string }>;
  const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

  const safeLimit = Math.min(Math.max(1, Math.trunc(filter.limit)), 100);
  const offset = (Math.max(1, Math.trunc(filter.page)) - 1) * safeLimit;
  const dataParams = [...params, safeLimit, offset];
  const rows = (await manager.query(
    `SELECT n.*, b.name AS branch_name
       FROM public.admin_notifications n
       LEFT JOIN public.branches b ON b.id = n.branch_id AND b.library_id = n.library_id AND b.deleted_at IS NULL
     ${whereSql}
     ORDER BY n.created_at DESC, n.id DESC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams,
  )) as AdminNotificationSqlRow[];
  return { items: rows.map(mapAdminNotificationRow), total };
}

export async function getAdminNotificationByIdForUpdate(
  manager: EntityManager,
  libraryId: string,
  id: string,
  branchId?: string,
): Promise<AdminCommunicationNotificationDomain | null> {
  const rows = (await manager.query(BY_ID_FOR_UPDATE_SQL, [libraryId, id, branchId ?? null])) as AdminNotificationSqlRow[];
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
