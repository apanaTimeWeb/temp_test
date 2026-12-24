// RESPONSIBILITY: Syncs published Superadmin in-app notices into public.admin_notifications (Notification Bell) idempotently per (source_notice_id, library_id, branch_id).
// FLOW: syncNoticeToAdminNoticesAsync -> superadmin-communication-notices-bell-sync.helper.ts -> PostgreSQL (admin_notifications)

import { randomUUID } from 'node:crypto';

import {
  mapNoticePriorityToBellPriority,
  NOTICE_DEFAULT_CATEGORY,
  normalizeNoticePriority,
  resolveNoticeBellActionLink,
  resolveNoticeBellIcon,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-domain/superadmin-communication-notices-record.schema.js';
import {
  UUID_REGEX,
  type QueryRunnerLike,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-overview-helpers.js';
import type { CommunicationNoticeRecord } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-types/superadmin-communication-notices-record.types.js';

export interface NoticeSyncBranchTarget {
  readonly id: string;
  readonly library_id: string;
}

/** Soft-deletes any active Bell notifications mirrored from the given Superadmin notice. */
export async function softDeleteSyncedBellNotificationsAsync(
  executor: QueryRunnerLike,
  noticeId: string,
): Promise<void> {
  if (!UUID_REGEX.test(noticeId)) return;
  await executor.query(
    `UPDATE public.admin_notifications
        SET deleted_at = NOW(), updated_at = NOW(), revision = revision + 1
      WHERE source_notice_id = $1::uuid AND deleted_at IS NULL`,
    [noticeId],
  );
}

/** Upserts Bell notifications for matching library branches while keeping target_roles and priority in sync. */
export async function syncNoticeToBellNotificationsAsync(
  executor: QueryRunnerLike,
  record: CommunicationNoticeRecord,
  branches: readonly NoticeSyncBranchTarget[],
  markUnread = false,
): Promise<number> {
  if (!UUID_REGEX.test(record.id)) return 0;
  const branchIds = branches.map((b) => b.id);
  if (branchIds.length === 0) {
    await softDeleteSyncedBellNotificationsAsync(executor, record.id);
    return 0;
  }

  await executor.query(
    `UPDATE public.admin_notifications
        SET deleted_at = NOW(), updated_at = NOW(), revision = revision + 1
      WHERE source_notice_id = $1::uuid
        AND deleted_at IS NULL
        AND NOT (branch_id = ANY($2::uuid[]))`,
    [record.id, branchIds],
  );

  const safeTitle = record.title.trim().slice(0, 160);
  const safeMessage = record.message.trim();
  const priority = normalizeNoticePriority(record.priority);
  const bellPriority = mapNoticePriorityToBellPriority(priority);
  const category = (record.category?.trim() || NOTICE_DEFAULT_CATEGORY).slice(0, 64);
  const icon = resolveNoticeBellIcon(priority);
  const roles = record.targetRoles.length > 0 ? record.targetRoles : (['ADMIN', 'MANAGER'] as const);
  const targetRolesJson = JSON.stringify(roles);
  const actionLink = resolveNoticeBellActionLink(roles);

  let syncedCount = 0;
  for (const branch of branches) {
    const existing = (await executor.query(
      `SELECT id::text AS id
         FROM public.admin_notifications
        WHERE source_notice_id = $1::uuid
          AND library_id = $2::uuid
          AND branch_id = $3::uuid
          AND deleted_at IS NULL
        LIMIT 1`,
      [record.id, branch.library_id, branch.id],
    )) as Array<{ id: string }>;

    if (existing[0]?.id) {
      await executor.query(
        `UPDATE public.admin_notifications
            SET title = $2, message = $3, category = $4,
                priority = $5::public.admin_notifications_priority_enum,
                icon = $6, action_link = $7, target_roles = $8::jsonb,
                is_read = CASE WHEN $9::boolean THEN false ELSE is_read END,
                revision = revision + 1, updated_at = NOW()
          WHERE id = $1::uuid AND deleted_at IS NULL`,
        [existing[0].id, safeTitle, safeMessage, category, bellPriority, icon, actionLink, targetRolesJson, markUnread],
      );
    } else {
      await executor.query(
        `INSERT INTO public.admin_notifications (
           id, library_id, branch_id, source_notice_id,
           title, message, category, priority, icon, action_link, target_roles, is_read, revision
         ) VALUES (
           $1::uuid, $2::uuid, $3::uuid, $4::uuid,
           $5, $6, $7, $8::public.admin_notifications_priority_enum,
           $9, $10, $11::jsonb, false, 0
         )`,
        [randomUUID(), branch.library_id, branch.id, record.id, safeTitle, safeMessage, category, bellPriority, icon, actionLink, targetRolesJson],
      );
    }
    syncedCount += 1;
  }
  return syncedCount;
}
