// RESPONSIBILITY: Module-local SQL helpers merging active published admin_notices into Admin Notification Center reads/writes (Option B / BUG-0033).
// FLOW: read.repository.ts | write.repository.ts -> notices.helper.ts -> PostgreSQL (admin_notices, admin_notice_reads)

import { randomUUID } from 'node:crypto';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { mapAdminNotificationRow } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-mappers/admin-communication-notification-center.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminCommunicationNotificationDomain } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-domain/admin-communication-notification-center.domain.js';
import type { AdminNotificationSqlRow } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-types/admin-communication-notification-center.types.js';

const ADMIN_ROLE_NOTIF_PRED = `COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["ADMIN"]'::jsonb`;
const ADMIN_ROLE_NOTICE_PRED = `COALESCE(an.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["ADMIN"]'::jsonb`;
const NOTICE_ACTIVE_PRED = `UPPER(COALESCE(an.status, 'PUBLISHED')) = 'PUBLISHED'
  AND (an.publish_at IS NULL OR an.publish_at <= NOW())
  AND (an.valid_till IS NULL OR an.valid_till >= (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(BTRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata'))::date)`;

const BRANCH_EXPR = (alias: string) =>
  `CASE WHEN ${alias}.branch_id IS NULL THEN 'All Branches' WHEN b.name IS NOT NULL THEN b.name ELSE 'Archived Branch' END AS branch_name`;

export function buildAdminNotificationInboxSource(
  libraryId: string,
  userId?: string,
  branchId?: string,
): { sourceSql: string; params: unknown[] } {
  const params: unknown[] = [libraryId];
  let notifJoin = '';
  let notifReadExpr = 'n.is_read';
  let notifWhere = `n.library_id = $1::uuid AND n.deleted_at IS NULL AND ${ADMIN_ROLE_NOTIF_PRED}`;
  let noticeJoin = '';
  let noticeReadExpr = 'false';
  let noticeWhere = `an.library_id = $1::uuid AND an.deleted_at IS NULL AND ${NOTICE_ACTIVE_PRED} AND ${ADMIN_ROLE_NOTICE_PRED}`;

  if (userId) {
    params.push(userId);
    const uIdx = `$${params.length}::uuid`;
    notifJoin = ` LEFT JOIN public.admin_notification_reads nr ON nr.notification_id = n.id AND nr.user_id = ${uIdx}`;
    notifReadExpr = 'COALESCE(nr.is_read, n.is_read)';
    notifWhere += ` AND nr.dismissed_at IS NULL`;
    noticeJoin = ` LEFT JOIN public.admin_notice_reads anr ON anr.notice_id = an.id AND anr.library_id = an.library_id AND anr.user_id = ${uIdx}`;
    noticeReadExpr = '(anr.id IS NOT NULL)';
  }
  if (branchId) {
    params.push(branchId);
    const bIdx = `$${params.length}::uuid`;
    notifWhere += ` AND (n.branch_id = ${bIdx} OR n.branch_id IS NULL)`;
    noticeWhere += ` AND (an.branch_id = ${bIdx} OR an.branch_id IS NULL)`;
  }

  const notifSelect = `SELECT n.id, n.library_id, n.branch_id, n.title, n.message, n.category, n.priority::text AS priority, n.icon, n.action_link, ${notifReadExpr} AS is_read, n.created_at, n.updated_at, ${BRANCH_EXPR('n')}
    FROM public.admin_notifications n${notifJoin}
    LEFT JOIN public.branches b ON b.id = n.branch_id AND b.library_id = n.library_id AND b.deleted_at IS NULL
   WHERE ${notifWhere}`;
  const noticeSelect = `SELECT an.id, an.library_id, an.branch_id, an.title, an.message, 'Platform Notice'::text AS category, an.priority::text AS priority, 'In-App'::text AS icon, '/admin/admin_communication/communication_notification_center'::text AS action_link, ${noticeReadExpr} AS is_read, an.created_at, an.updated_at, ${BRANCH_EXPR('an')}
    FROM public.admin_notices an${noticeJoin}
    LEFT JOIN public.branches b ON b.id = an.branch_id AND b.library_id = an.library_id AND b.deleted_at IS NULL
   WHERE ${noticeWhere}`;

  return { sourceSql: `(${notifSelect} UNION ALL ${noticeSelect})`, params };
}

export async function getAdminNoticeByIdForUpdate(
  manager: EntityManager,
  libraryId: string,
  id: string,
  branchId?: string,
  userId?: string,
): Promise<AdminCommunicationNotificationDomain | null> {
  const params: unknown[] = [libraryId, id, branchId ?? null];
  let joinSql = '';
  let isReadExpr = 'false';
  if (userId) {
    params.push(userId);
    joinSql = ` LEFT JOIN public.admin_notice_reads anr ON anr.notice_id = an.id AND anr.library_id = an.library_id AND anr.user_id = $4::uuid`;
    isReadExpr = '(anr.id IS NOT NULL)';
  }
  const rows = (await manager.query(
    `SELECT an.id, an.library_id, an.branch_id, an.title, an.message, 'Platform Notice'::text AS category,
            an.priority::text AS priority, 'In-App'::text AS icon,
            '/admin/admin_communication/communication_notification_center'::text AS action_link,
            ${isReadExpr} AS is_read, an.created_at, an.updated_at,
            CASE WHEN an.branch_id IS NULL THEN 'All Branches' ELSE COALESCE((SELECT b.name FROM public.branches b WHERE b.id = an.branch_id AND b.library_id = an.library_id AND b.deleted_at IS NULL LIMIT 1), 'Archived Branch') END AS branch_name
       FROM public.admin_notices an${joinSql}
      WHERE an.library_id = $1::uuid AND an.id = $2::uuid
        AND ($3::uuid IS NULL OR an.branch_id = $3::uuid OR an.branch_id IS NULL)
        AND an.deleted_at IS NULL AND ${NOTICE_ACTIVE_PRED} AND ${ADMIN_ROLE_NOTICE_PRED}
      FOR UPDATE OF an`,
    params,
  )) as AdminNotificationSqlRow[];
  return rows[0] ? mapAdminNotificationRow(rows[0]) : null;
}

export async function toggleAdminNoticeReadRow(
  manager: EntityManager,
  libraryId: string,
  id: string,
  userId: string,
  isRead: boolean,
  branchId?: string,
): Promise<AdminCommunicationNotificationDomain | null> {
  const notice = await getAdminNoticeByIdForUpdate(manager, libraryId, id, branchId, userId);
  if (!notice) return null;
  if (isRead) {
    await manager.query(
      `INSERT INTO public.admin_notice_reads (id, library_id, notice_id, user_id, read_at)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, NOW())
       ON CONFLICT (notice_id, user_id) DO NOTHING`,
      [randomUUID(), libraryId, id, userId],
    );
  } else {
    await manager.query(
      `DELETE FROM public.admin_notice_reads WHERE library_id = $1::uuid AND notice_id = $2::uuid AND user_id = $3::uuid`,
      [libraryId, id, userId],
    );
  }
  return { ...notice, isRead };
}

export async function markAllAdminNoticesReadRows(
  manager: EntityManager,
  libraryId: string,
  userId: string,
  branchId?: string,
): Promise<number> {
  const params: unknown[] = [libraryId, userId];
  let branchFilter = '';
  if (branchId) {
    params.push(branchId);
    branchFilter = ` AND (an.branch_id = $${params.length}::uuid OR an.branch_id IS NULL)`;
  }
  const rows = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_notice_reads (id, library_id, notice_id, user_id, read_at)
       SELECT gen_random_uuid(), an.library_id, an.id, $2::uuid, NOW()
         FROM public.admin_notices an
         LEFT JOIN public.admin_notice_reads anr
           ON anr.notice_id = an.id AND anr.library_id = an.library_id AND anr.user_id = $2::uuid
        WHERE an.library_id = $1::uuid AND an.deleted_at IS NULL
          AND ${NOTICE_ACTIVE_PRED} AND ${ADMIN_ROLE_NOTICE_PRED}
          AND anr.id IS NULL${branchFilter}
       ON CONFLICT (notice_id, user_id) DO NOTHING
       RETURNING notice_id AS id`,
      params,
    ),
  ) as Array<{ id: string }>;
  return rows.length;
}
