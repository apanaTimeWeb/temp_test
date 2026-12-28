// RESPONSIBILITY: Parameterized SQL helpers merging active published admin_notices into Admin header bell queries (Option B / BUG-0033).
// FLOW: AdminNavigationShellService -> admin-navigation-shell-notifications.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import type { DataSource } from 'typeorm';

const ADMIN_ROLE_NOTIF_PRED = `COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["ADMIN"]'::jsonb`;
const ADMIN_ROLE_NOTICE_PRED = `COALESCE(an.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["ADMIN"]'::jsonb`;
const NOTICE_ACTIVE_PRED = `UPPER(COALESCE(an.status, 'PUBLISHED')) = 'PUBLISHED'
  AND (an.publish_at IS NULL OR an.publish_at <= NOW())
  AND (an.valid_till IS NULL OR an.valid_till >= (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(BTRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata'))::date)`;

const BRANCH_NAME_EXPR = (alias: string) =>
  `CASE WHEN ${alias}.branch_id IS NULL THEN 'All Branches' WHEN b.name IS NOT NULL THEN b.name ELSE 'Archived Branch' END AS branch_name`;

export async function queryAdminHeaderUnreadCount(
  ds: DataSource,
  validLibraryId: string,
  validBranchId: string | null,
  validUserId: string | null,
): Promise<number> {
  const userJoin = validUserId
    ? `LEFT JOIN public.admin_notification_reads nr ON nr.notification_id = n.id AND nr.user_id = $3::uuid`
    : '';
  const unreadPred = validUserId
    ? `nr.dismissed_at IS NULL AND COALESCE(nr.is_read, false) = false`
    : `n.is_read = false`;
  const noticeJoin = validUserId
    ? `LEFT JOIN public.admin_notice_reads anr ON anr.notice_id = an.id AND anr.library_id = an.library_id AND anr.user_id = $3::uuid`
    : '';
  const noticeUnreadPred = validUserId ? `AND anr.id IS NULL` : '';
  const params = validUserId ? [validLibraryId, validBranchId, validUserId] : [validLibraryId, validBranchId];

  const rows = (await ds.query(
    `SELECT (
       (SELECT COUNT(*)::int FROM public.admin_notifications n ${userJoin}
         WHERE n.library_id = $1::uuid AND ($2::uuid IS NULL OR n.branch_id = $2::uuid OR n.branch_id IS NULL)
           AND ${unreadPred} AND n.deleted_at IS NULL AND ${ADMIN_ROLE_NOTIF_PRED})
       +
       (SELECT COUNT(*)::int FROM public.admin_notices an ${noticeJoin}
         WHERE an.library_id = $1::uuid AND ($2::uuid IS NULL OR an.branch_id = $2::uuid OR an.branch_id IS NULL)
           AND an.deleted_at IS NULL AND ${NOTICE_ACTIVE_PRED} AND ${ADMIN_ROLE_NOTICE_PRED}
           ${noticeUnreadPred})
     )::int AS total`,
    params,
  )) as Array<{ total?: number | string }>;
  return Number(rows[0]?.total ?? 0);
}

export async function queryAdminHeaderNotifications(
  ds: DataSource,
  validLibraryId: string,
  validBranchId: string | null,
  validUserId: string | null,
): Promise<Array<Record<string, unknown>>> {
  const userJoin = validUserId
    ? `LEFT JOIN public.admin_notification_reads nr ON nr.notification_id = n.id AND nr.user_id = $3::uuid`
    : '';
  const isReadExpr = validUserId ? `COALESCE(nr.is_read, false) AS is_read` : `n.is_read AS is_read`;
  const dismissedPred = validUserId ? `AND nr.dismissed_at IS NULL` : '';
  const noticeJoin = validUserId
    ? `LEFT JOIN public.admin_notice_reads anr ON anr.notice_id = an.id AND anr.library_id = an.library_id AND anr.user_id = $3::uuid`
    : '';
  const noticeIsReadExpr = validUserId ? `(anr.id IS NOT NULL) AS is_read` : `false AS is_read`;
  const params = validUserId ? [validLibraryId, validBranchId, validUserId] : [validLibraryId, validBranchId];

  return (await ds.query(
    `SELECT id, title, message, category, priority, is_read, created_at, branch_name
       FROM (
         SELECT n.id::text AS id, n.title, n.message, n.category, n.priority::text AS priority, ${isReadExpr}, n.created_at,
                ${BRANCH_NAME_EXPR('n')}
           FROM public.admin_notifications n ${userJoin}
           LEFT JOIN public.branches b ON b.id = n.branch_id AND b.library_id = n.library_id AND b.deleted_at IS NULL
          WHERE n.library_id = $1::uuid AND ($2::uuid IS NULL OR n.branch_id = $2::uuid OR n.branch_id IS NULL)
            ${dismissedPred} AND n.deleted_at IS NULL AND ${ADMIN_ROLE_NOTIF_PRED}
         UNION ALL
         SELECT an.id::text AS id, an.title, an.message, 'Platform Notice'::text AS category, an.priority::text AS priority, ${noticeIsReadExpr}, an.created_at,
                ${BRANCH_NAME_EXPR('an')}
           FROM public.admin_notices an ${noticeJoin}
           LEFT JOIN public.branches b ON b.id = an.branch_id AND b.library_id = an.library_id AND b.deleted_at IS NULL
          WHERE an.library_id = $1::uuid AND ($2::uuid IS NULL OR an.branch_id = $2::uuid OR an.branch_id IS NULL)
            AND an.deleted_at IS NULL AND ${NOTICE_ACTIVE_PRED} AND ${ADMIN_ROLE_NOTICE_PRED}
       ) combined
      ORDER BY created_at DESC, id DESC
      LIMIT 15`,
    params,
  )) as Array<Record<string, unknown>>;
}

export async function markAllAdminHeaderNoticesRead(
  ds: DataSource,
  validLibraryId: string,
  validBranchId: string | null,
  validUserId: string,
): Promise<number> {
  const rows = extractReturningRows(
    await ds.query(
      `INSERT INTO public.admin_notice_reads (id, library_id, notice_id, user_id, read_at)
       SELECT gen_random_uuid(), an.library_id, an.id, $3::uuid, NOW()
         FROM public.admin_notices an
         LEFT JOIN public.admin_notice_reads anr
           ON anr.notice_id = an.id AND anr.library_id = an.library_id AND anr.user_id = $3::uuid
        WHERE an.library_id = $1::uuid AND ($2::uuid IS NULL OR an.branch_id = $2::uuid OR an.branch_id IS NULL)
          AND an.deleted_at IS NULL AND ${NOTICE_ACTIVE_PRED} AND ${ADMIN_ROLE_NOTICE_PRED}
          AND anr.id IS NULL
       ON CONFLICT (notice_id, user_id) DO NOTHING
       RETURNING notice_id::text AS id`,
      [validLibraryId, validBranchId, validUserId],
    ),
  ) as Array<{ id: string }>;
  return rows.length;
}

export async function markAdminHeaderNoticeRead(
  ds: DataSource,
  validLibraryId: string,
  validId: string,
  validBranchId: string | null,
  validUserId: string,
): Promise<string | null> {
  const found = (await ds.query(
    `SELECT an.id::text AS id
       FROM public.admin_notices an
      WHERE an.library_id = $1::uuid AND an.id = $3::uuid
        AND ($2::uuid IS NULL OR an.branch_id = $2::uuid OR an.branch_id IS NULL)
        AND an.deleted_at IS NULL AND ${NOTICE_ACTIVE_PRED} AND ${ADMIN_ROLE_NOTICE_PRED}
      LIMIT 1`,
    [validLibraryId, validBranchId, validId],
  )) as Array<{ id?: string }>;
  if (!found[0]?.id) return null;
  await ds.query(
    `INSERT INTO public.admin_notice_reads (id, library_id, notice_id, user_id, read_at)
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, NOW())
     ON CONFLICT (notice_id, user_id) DO NOTHING`,
    [randomUUID(), validLibraryId, validId, validUserId],
  );
  return validId;
}
