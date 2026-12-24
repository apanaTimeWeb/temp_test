// RESPONSIBILITY: Syncs active IN_APP Superadmin notices into public.admin_notices and rings the Notification Bell with tenant-tz expiry, target_roles, and priority parity.
// FLOW: SuperadminCommunicationNoticesOverviewRepository -> syncNoticeToAdminNoticesAsync -> PostgreSQL (branches, libraries, admin_notices, admin_notifications)

import { randomUUID } from 'node:crypto';

import {
  NOTICE_DEFAULT_TIMEZONE,
  normalizeNoticePriority,
  resolveNoticeBusinessDate,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-domain/superadmin-communication-notices-record.schema.js';
import {
  softDeleteSyncedBellNotificationsAsync,
  syncNoticeToBellNotificationsAsync,
  type NoticeSyncBranchTarget,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-bell-sync.helper.js';
import {
  UUID_REGEX,
  type QueryRunnerLike,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-overview-helpers.js';
import type { CommunicationNoticeRecord } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-types/superadmin-communication-notices-record.types.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function resolveValidTillDate(raw: string | undefined): string {
  const trimmed = String(raw ?? '').trim().slice(0, 10);
  if (DATE_RE.test(trimmed)) return trimmed;
  return resolveNoticeBusinessDate(NOTICE_DEFAULT_TIMEZONE, new Date(Date.now() + 30 * 86_400_000));
}

/** Soft-deletes mirrored admin_notices and Bell notifications for the given Superadmin notice. */
export async function softDeleteSyncedAdminNoticesAsync(executor: QueryRunnerLike, noticeId: string): Promise<void> {
  if (!UUID_REGEX.test(noticeId)) return;
  await executor.query(
    `UPDATE public.admin_notices SET deleted_at = NOW(), updated_at = NOW(), revision = revision + 1
      WHERE superadmin_notice_id = $1::uuid AND deleted_at IS NULL`,
    [noticeId],
  );
  await softDeleteSyncedBellNotificationsAsync(executor, noticeId);
}

/** Mirrors an active, non-expired IN_APP notice to eligible library branches and rings their Notification Bell. */
export async function syncNoticeToAdminNoticesAsync(
  executor: QueryRunnerLike,
  record: CommunicationNoticeRecord,
  options: { markUnreadBell?: boolean } = {},
): Promise<{ inAppBellSynced: boolean }> {
  if (!UUID_REGEX.test(record.id)) return { inAppBellSynced: false };
  const validTill = resolveValidTillDate(record.validTill);
  const statusUpper = String(record.status ?? '').toUpperCase();
  const hasInApp = (record.deliveryChannels ?? ['IN_APP']).includes('IN_APP');
  if (!hasInApp || ['DRAFT', 'ARCHIVED', 'DELETED', 'EXPIRED'].includes(statusUpper)) {
    await softDeleteSyncedAdminNoticesAsync(executor, record.id);
    return { inAppBellSynced: false };
  }

  let branches: NoticeSyncBranchTarget[] = [];
  if (record.audienceScope === 'SPECIFIC_LIBRARIES') {
    const validIds = (record.targetLibraryIds ?? []).filter((id) => UUID_REGEX.test(id));
    if (validIds.length === 0) {
      await softDeleteSyncedAdminNoticesAsync(executor, record.id);
      return { inAppBellSynced: false };
    }
    branches = (await executor.query(
      `SELECT b.id::text AS id, b.library_id::text AS library_id FROM public.branches b
         JOIN public.libraries l ON l.id = b.library_id AND l.deleted_at IS NULL
        WHERE b.deleted_at IS NULL AND b.library_id = ANY($1::uuid[])
          AND $2::date >= (NOW() AT TIME ZONE COALESCE(NULLIF(BTRIM(l.timezone), ''), $3::text))::date`,
      [validIds, validTill, NOTICE_DEFAULT_TIMEZONE],
    )) as NoticeSyncBranchTarget[];
  } else {
    branches = (await executor.query(
      `SELECT b.id::text AS id, b.library_id::text AS library_id FROM public.branches b
         JOIN public.libraries l ON l.id = b.library_id AND l.deleted_at IS NULL
        WHERE b.deleted_at IS NULL
          AND $1::date >= (NOW() AT TIME ZONE COALESCE(NULLIF(BTRIM(l.timezone), ''), $2::text))::date`,
      [validTill, NOTICE_DEFAULT_TIMEZONE],
    )) as NoticeSyncBranchTarget[];
  }

  const branchIds = branches.map((b) => b.id);
  if (branchIds.length === 0) {
    await softDeleteSyncedAdminNoticesAsync(executor, record.id);
    return { inAppBellSynced: false };
  }
  await executor.query(
    `UPDATE public.admin_notices SET deleted_at = NOW(), updated_at = NOW(), revision = revision + 1
      WHERE superadmin_notice_id = $1::uuid AND deleted_at IS NULL AND NOT (branch_id = ANY($2::uuid[]))`,
    [record.id, branchIds],
  );

  const safeTitle = record.title.trim().slice(0, 160);
  const safeMessage = record.message.trim();
  const priority = normalizeNoticePriority(record.priority);
  const channelsJson = JSON.stringify(record.deliveryChannels ?? ['IN_APP']);
  const rolesJson = JSON.stringify(record.targetRoles.length > 0 ? record.targetRoles : ['ADMIN', 'MANAGER']);

  for (const branch of branches) {
    const existing = (await executor.query(
      `SELECT id::text AS id FROM public.admin_notices
        WHERE superadmin_notice_id = $1::uuid AND library_id = $2::uuid AND branch_id = $3::uuid AND deleted_at IS NULL LIMIT 1`,
      [record.id, branch.library_id, branch.id],
    )) as Array<{ id: string }>;
    if (existing[0]?.id) {
      await executor.query(
        `UPDATE public.admin_notices SET title = $2, message = $3, valid_till = $4::date, priority = $5::public.admin_notices_priority_enum,
                channels = $6::jsonb, target_roles = $7::jsonb, revision = revision + 1, updated_at = NOW()
          WHERE id = $1::uuid AND deleted_at IS NULL`,
        [existing[0].id, safeTitle, safeMessage, validTill, priority, channelsJson, rolesJson],
      );
    } else {
      await executor.query(
        `INSERT INTO public.admin_notices (id, library_id, branch_id, superadmin_notice_id, title, message, valid_till, priority, channels, target_roles, revision)
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5, $6, $7::date, $8::public.admin_notices_priority_enum, $9::jsonb, $10::jsonb, 0)`,
        [randomUUID(), branch.library_id, branch.id, record.id, safeTitle, safeMessage, validTill, priority, channelsJson, rolesJson],
      );
    }
  }
  const bellCount = await syncNoticeToBellNotificationsAsync(executor, record, branches, Boolean(options.markUnreadBell));
  return { inAppBellSynced: bellCount > 0 };
}
