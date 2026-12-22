// RESPONSIBILITY: Syncs published Superadmin in-app notices into target libraries' public.admin_notices inside the active transaction.
// FLOW: SuperadminCommunicationNoticesOverviewRepository -> syncNoticeToAdminNoticesAsync -> PostgreSQL (branches, admin_notices)

import { randomUUID } from 'node:crypto';

import {
  UUID_REGEX,
  type QueryRunnerLike,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-overview-helpers.js';
import type { CommunicationNoticeRecord } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-types/superadmin-communication-notices-record.types.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function resolveValidTillDate(raw: string | undefined): string {
  const trimmed = String(raw ?? '').trim().slice(0, 10);
  if (DATE_RE.test(trimmed)) return trimmed;
  const fallback = new Date(Date.now() + 30 * 86_400_000);
  return fallback.toISOString().slice(0, 10);
}

/** Soft-deletes any public.admin_notices rows previously mirrored from the given Superadmin notice. */
export async function softDeleteSyncedAdminNoticesAsync(
  executor: QueryRunnerLike,
  noticeId: string,
): Promise<void> {
  if (!UUID_REGEX.test(noticeId)) return;
  await executor.query(
    `UPDATE public.admin_notices
        SET deleted_at = NOW(), updated_at = NOW(), revision = revision + 1
      WHERE superadmin_notice_id = $1::uuid AND deleted_at IS NULL`,
    [noticeId],
  );
}

/** Mirrors an active IN_APP Superadmin notice to all matching library branches in public.admin_notices. */
export async function syncNoticeToAdminNoticesAsync(
  executor: QueryRunnerLike,
  record: CommunicationNoticeRecord,
): Promise<void> {
  if (!UUID_REGEX.test(record.id)) return;

  const statusUpper = String(record.status ?? '').toUpperCase();
  const hasInApp = (record.deliveryChannels ?? ['IN_APP']).includes('IN_APP');
  const shouldBeVisible =
    hasInApp && statusUpper !== 'DRAFT' && statusUpper !== 'ARCHIVED' && statusUpper !== 'DELETED';

  if (!shouldBeVisible) {
    await softDeleteSyncedAdminNoticesAsync(executor, record.id);
    return;
  }

  let branches: Array<{ id: string; library_id: string }> = [];
  if (record.audienceScope === 'SPECIFIC_LIBRARIES') {
    const validIds = (record.targetLibraryIds ?? []).filter((id) => UUID_REGEX.test(id));
    if (validIds.length === 0) {
      await softDeleteSyncedAdminNoticesAsync(executor, record.id);
      return;
    }
    branches = (await executor.query(
      `SELECT id::text AS id, library_id::text AS library_id
         FROM public.branches
        WHERE deleted_at IS NULL AND library_id = ANY($1::uuid[])`,
      [validIds],
    )) as Array<{ id: string; library_id: string }>;
  } else {
    branches = (await executor.query(
      `SELECT id::text AS id, library_id::text AS library_id
         FROM public.branches
        WHERE deleted_at IS NULL`,
    )) as Array<{ id: string; library_id: string }>;
  }

  const branchIds = branches.map((b) => b.id);
  if (branchIds.length === 0) {
    await softDeleteSyncedAdminNoticesAsync(executor, record.id);
    return;
  }

  await executor.query(
    `UPDATE public.admin_notices
        SET deleted_at = NOW(), updated_at = NOW(), revision = revision + 1
      WHERE superadmin_notice_id = $1::uuid
        AND deleted_at IS NULL
        AND NOT (branch_id = ANY($2::uuid[]))`,
    [record.id, branchIds],
  );

  const safeTitle = record.title.trim().slice(0, 160);
  const safeMessage = record.message.trim();
  const validTill = resolveValidTillDate(record.validTill);
  const channelsJson = JSON.stringify(record.deliveryChannels ?? ['IN_APP']);

  for (const branch of branches) {
    const existing = (await executor.query(
      `SELECT id::text AS id
         FROM public.admin_notices
        WHERE superadmin_notice_id = $1::uuid
          AND library_id = $2::uuid
          AND branch_id = $3::uuid
          AND deleted_at IS NULL
        LIMIT 1`,
      [record.id, branch.library_id, branch.id],
    )) as Array<{ id: string }>;

    if (existing[0]?.id) {
      await executor.query(
        `UPDATE public.admin_notices
            SET title = $2, message = $3, valid_till = $4::date,
                channels = $5::jsonb, revision = revision + 1, updated_at = NOW()
          WHERE id = $1::uuid AND deleted_at IS NULL`,
        [existing[0].id, safeTitle, safeMessage, validTill, channelsJson],
      );
    } else {
      await executor.query(
        `INSERT INTO public.admin_notices (
           id, library_id, branch_id, superadmin_notice_id,
           title, message, valid_till, priority, channels, revision
         ) VALUES (
           $1::uuid, $2::uuid, $3::uuid, $4::uuid,
           $5, $6, $7::date, 'STANDARD', $8::jsonb, 0
         )`,
        [
          randomUUID(),
          branch.library_id,
          branch.id,
          record.id,
          safeTitle,
          safeMessage,
          validTill,
          channelsJson,
        ],
      );
    }
  }
}
