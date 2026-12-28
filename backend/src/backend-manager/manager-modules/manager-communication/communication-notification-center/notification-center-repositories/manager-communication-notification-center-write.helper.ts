// RESPONSIBILITY: Parameterized SQL helpers for notification member contact lookup, WhatsApp queueing, broadcast counts, and notice read fallback.
// FLOW: ManagerCommunicationNotificationCenterRepository -> write.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { ManagerCommunicationNotificationCenterMapper } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-mappers/manager-communication-notification-center.mapper.js';
import { toUuidOrNull } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-repositories/manager-communication-notification-center-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerNotificationDomain } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-domain/manager-communication-notification-center.domain.js';
import type {
  ManagerNotificationActorContext,
  ManagerNotificationRow,
  ManagerNotificationWriteInput,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-types/manager-communication-notification-center.types.js';

export async function resolveNotificationRecipientContact(
  manager: EntityManager,
  libraryId: string,
  memberUuid: string | null,
  input: ManagerNotificationWriteInput,
): Promise<{ resolvedPhone?: string; resolvedEmail?: string }> {
  let resolvedPhone = input.recipientPhone?.trim() || undefined;
  let resolvedEmail = input.recipientEmail?.trim() || undefined;
  if (memberUuid && (!resolvedPhone || !resolvedEmail)) {
    const contactRows = (await manager.query(
      `SELECT NULLIF(BTRIM(phone), '') AS phone, NULLIF(BTRIM(email), '') AS email
         FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId, memberUuid],
    )) as Array<{ phone?: string | null; email?: string | null }>;
    const contact = contactRows[0];
    if (!resolvedPhone && contact?.phone) resolvedPhone = contact.phone;
    if (!resolvedEmail && contact?.email) resolvedEmail = contact.email;
  }
  return { resolvedPhone, resolvedEmail };
}

const WHATSAPP_FANOUT_BATCH_SIZE = 500;
const WHATSAPP_FANOUT_MAX_RECIPIENTS = 5000;

export interface WhatsappFanoutResult {
  readonly queuedCount: number;
  readonly totalEligible: number;
  readonly truncated: boolean;
}

/**
 * Queues MANUAL_FREE_WEB WhatsApp log rows; never emits WHATSAPP_LOG.DISPATCHED (AUTO_API_* only).
 * Paginates ALL_STUDENTS in batches of 500 up to an explicit ceiling of 5000 instead of silently dropping rows.
 */
export async function queueWhatsAppNoticeLogs(
  manager: EntityManager,
  libraryId: string,
  input: ManagerNotificationWriteInput,
  recipientVal: string,
  memberUuid: string | null,
  resolvedPhone?: string,
): Promise<WhatsappFanoutResult | undefined> {
  if (recipientVal.toUpperCase() === 'ALL_STUDENTS') {
    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS cnt
         FROM public.admin_members m
        WHERE m.library_id = $1::uuid AND m.branch_id = $2::uuid
          AND m.deleted_at IS NULL AND m.status::text = 'ACTIVE'
          AND NULLIF(BTRIM(COALESCE(m.phone, '')), '') IS NOT NULL`,
      [libraryId, input.branchId],
    )) as Array<{ cnt?: number | string }>;
    const messageSlice = input.message.slice(0, 2000);
    let lastMemberId: string | null = null;
    let queuedCount = 0;

    while (queuedCount < WHATSAPP_FANOUT_MAX_RECIPIENTS) {
      const remainingBudget = Math.min(WHATSAPP_FANOUT_BATCH_SIZE, WHATSAPP_FANOUT_MAX_RECIPIENTS - queuedCount);
      const rawInserted = await manager.query(
        `INSERT INTO public.admin_whatsapp_logs (
           id, library_id, branch_id, member_id, recipient_phone,
           status, message_type, dispatch_mode, message_content, revision
         )
         SELECT gen_random_uuid(), m.library_id, m.branch_id, m.id, m.phone,
                'QUEUED'::public.admin_whatsapp_logs_status_enum, 'notice', 'MANUAL_FREE_WEB', $3, 0
           FROM public.admin_members m
          WHERE m.library_id = $1::uuid AND m.branch_id = $2::uuid
            AND m.deleted_at IS NULL AND m.status::text = 'ACTIVE'
            AND NULLIF(BTRIM(COALESCE(m.phone, '')), '') IS NOT NULL
            AND ($4::uuid IS NULL OR m.id > $4::uuid)
          ORDER BY m.id ASC
          LIMIT $5::int
         RETURNING member_id::text AS member_id`,
        [libraryId, input.branchId, messageSlice, lastMemberId, remainingBudget],
      );
      const batchRows = (Array.isArray(rawInserted) && Array.isArray(rawInserted[0]) ? rawInserted[0] : Array.isArray(rawInserted) ? rawInserted : []) as Array<{ member_id?: string | null }>;
      queuedCount += batchRows.length;
      if (batchRows.length < remainingBudget) break;
      const tailId = batchRows[batchRows.length - 1]?.member_id ?? null;
      if (!tailId || tailId === lastMemberId) break;
      lastMemberId = tailId;
    }

    const totalEligible = Math.max(Number(countRows[0]?.cnt ?? 0), queuedCount);
    return {
      queuedCount,
      totalEligible,
      truncated: totalEligible > queuedCount,
    };
  }
  if (memberUuid) {
    await manager.query(
      `INSERT INTO public.admin_whatsapp_logs (
         id, library_id, branch_id, member_id, recipient_phone,
         status, message_type, dispatch_mode, message_content, revision
       )
       SELECT $1::uuid, m.library_id, m.branch_id, m.id, COALESCE(NULLIF(BTRIM($4), ''), m.phone),
              'QUEUED'::public.admin_whatsapp_logs_status_enum, 'notice', 'MANUAL_FREE_WEB', $5, 0
         FROM public.admin_members m
        WHERE m.library_id = $2::uuid AND m.id = $3::uuid AND m.deleted_at IS NULL
          AND NULLIF(BTRIM(COALESCE($4, m.phone, '')), '') IS NOT NULL
        LIMIT 1`,
      [randomUUID(), libraryId, memberUuid, resolvedPhone ?? null, input.message.slice(0, 2000)],
    );
    return undefined;
  }
  if (resolvedPhone) {
    await manager.query(
      `INSERT INTO public.admin_whatsapp_logs (
         id, library_id, branch_id, recipient_phone,
         status, message_type, dispatch_mode, message_content, revision
       ) VALUES (
         $1::uuid, $2::uuid, $3::uuid, $4,
         'QUEUED'::public.admin_whatsapp_logs_status_enum, 'notice', 'MANUAL_FREE_WEB', $5, 0
       )`,
      [randomUUID(), libraryId, input.branchId, resolvedPhone.slice(0, 32), input.message.slice(0, 2000)],
    );
  }
  return undefined;
}

export async function countBroadcastRecipients(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  channelUpper: string,
): Promise<number> {
  const contactColumn = channelUpper === 'EMAIL' ? 'm.email' : 'm.phone';
  const countRows = (await manager.query(
    `SELECT COUNT(*)::int AS "recipientCount"
       FROM public.admin_members m
      WHERE m.library_id = $1::uuid AND m.branch_id = $2::uuid
        AND m.deleted_at IS NULL AND m.status::text = 'ACTIVE'
        AND NULLIF(BTRIM(COALESCE(${contactColumn}, '')), '') IS NOT NULL`,
    [libraryId, branchId],
  )) as Array<{ recipientCount?: number | string }>;
  const parsedCount = Number(countRows[0]?.recipientCount ?? 0);
  return Number.isFinite(parsedCount) ? parsedCount : 0;
}

export async function markPlatformNoticeReadFallback(
  manager: EntityManager,
  libraryId: string,
  id: string,
  userId: string,
  actor: ManagerNotificationActorContext,
  isRead: boolean,
): Promise<ManagerNotificationDomain | null> {
  const noticeRows = (await manager.query(
    `SELECT an.id, an.branch_id AS "branchId", an.title, an.message, 'Platform Notice'::text AS category,
            CASE UPPER(COALESCE(an.priority::text, 'MEDIUM'))
              WHEN 'URGENT' THEN 'URGENT'
              WHEN 'HIGH' THEN 'HIGH'
              WHEN 'LOW' THEN 'LOW'
              ELSE 'MEDIUM'
            END AS priority,
            'In-App'::text AS icon, '/manager/manager_communication/communication_notification_center'::text AS "actionLink",
            $3::boolean AS "isRead", an.revision,
            COALESCE(an.target_roles, '["ADMIN","MANAGER"]'::jsonb) AS "targetRoles",
            an.created_at::text AS "createdAt"
       FROM public.admin_notices an
      WHERE an.library_id = $1::uuid AND an.id = $2::uuid AND an.deleted_at IS NULL
        AND UPPER(COALESCE(an.status, 'PUBLISHED')) = 'PUBLISHED'
        AND COALESCE(an.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["MANAGER"]'::jsonb
        AND ($4::uuid IS NULL OR an.branch_id = $4::uuid OR an.branch_id IS NULL)
      LIMIT 1`,
    [libraryId, id, isRead, toUuidOrNull(actor.actorBranchId) ?? null],
  )) as ManagerNotificationRow[];
  const notice = noticeRows[0];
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
      `DELETE FROM public.admin_notice_reads
        WHERE library_id = $1::uuid AND notice_id = $2::uuid AND user_id = $3::uuid`,
      [libraryId, id, userId],
    );
  }
  return ManagerCommunicationNotificationCenterMapper.toDomain(notice);
}
