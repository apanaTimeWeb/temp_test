// RESPONSIBILITY: SQL projection and filter helpers for notification center inbox union and member lookup.
// FLOW: ManagerCommunicationNotificationCenterReadRepository -> read.helper.ts -> PostgreSQL

import { NOTIFICATION_SELECT_COLUMNS, NOTIFICATION_SELECT_COLUMNS_USER } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-repositories/manager-communication-notification-center-audit.helper.js';

export const MASKED_PHONE_SQL = `CASE
  WHEN m.phone IS NULL OR BTRIM(m.phone) = '' THEN ''
  WHEN LENGTH(REGEXP_REPLACE(m.phone, '\\D', '', 'g')) < 4 THEN '••••'
  ELSE REPEAT('•', GREATEST(4, LENGTH(REGEXP_REPLACE(m.phone, '\\D', '', 'g')) - 4)) || RIGHT(REGEXP_REPLACE(m.phone, '\\D', '', 'g'), 4)
END`;

export function escapeLikePattern(raw: string): string {
  return raw.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
}

export function buildInboxUnionQuery(
  libraryId: string,
  userId: string | null,
  branchId?: string,
): { unionSql: string; params: unknown[] } {
  const params: unknown[] = [libraryId];
  let notifJoin = '';
  let notifWhere = `n.library_id = $1::uuid AND n.deleted_at IS NULL AND COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["MANAGER"]'::jsonb`;
  let noticeJoin = '';
  let noticeReadExpr = 'false';
  let noticeWhere = `an.library_id = $1::uuid AND an.deleted_at IS NULL AND UPPER(COALESCE(an.status, 'PUBLISHED')) = 'PUBLISHED' AND (an.publish_at IS NULL OR an.publish_at <= NOW()) AND COALESCE(an.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["MANAGER"]'::jsonb AND (an.valid_till IS NULL OR an.valid_till >= (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(BTRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata'))::date)`;
  if (userId) {
    params.push(userId);
    const uIdx = `$${params.length}::uuid`;
    notifJoin = ` LEFT JOIN public.admin_notification_reads nr ON nr.notification_id = n.id AND nr.user_id = ${uIdx}`;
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
  const notifSelect = userId ? NOTIFICATION_SELECT_COLUMNS_USER : NOTIFICATION_SELECT_COLUMNS;
  const noticeSelect = `an.id, an.branch_id AS "branchId", an.title, an.message, 'Platform Notice'::text AS category,
    CASE UPPER(COALESCE(an.priority::text, 'MEDIUM'))
      WHEN 'URGENT' THEN 'URGENT'
      WHEN 'HIGH' THEN 'HIGH'
      WHEN 'LOW' THEN 'LOW'
      ELSE 'MEDIUM'
    END AS priority,
    'In-App'::text AS icon, '/manager/manager_communication/communication_notification_center'::text AS "actionLink",
    ${noticeReadExpr} AS "isRead", an.revision,
    COALESCE(an.target_roles, '["ADMIN","MANAGER"]'::jsonb) AS "targetRoles",
    an.created_at::text AS "createdAt"`;

  const unionSql = `SELECT ${notifSelect} FROM public.admin_notifications n${notifJoin} WHERE ${notifWhere}
    UNION ALL
    SELECT ${noticeSelect} FROM public.admin_notices an${noticeJoin} WHERE ${noticeWhere}`;
  return { unionSql, params };
}
