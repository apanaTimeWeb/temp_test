// RESPONSIBILITY: Parameterized SQL write repository with locking, per-user isolation, audit logs, and outbox events for admin_notifications.
// FLOW: service -> ManagerCommunicationNotificationCenterRepository -> PostgreSQL (admin_notifications, admin_notification_reads, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { MANAGER_NOTIFICATION_CENTER_EVENTS } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-constants/manager-communication-notification-center.constants.js';
import {
  ManagerCommunicationNotificationNotFoundException,
  ManagerCommunicationNotificationUnauthorizedException,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-exceptions/manager-communication-notification-center.exceptions.js';
import { ManagerCommunicationNotificationCenterMapper } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-mappers/manager-communication-notification-center.mapper.js';
import {
  lockOwnedNotification,
  NOTIFICATION_SELECT_COLUMNS,
  NOTIFICATION_SELECT_COLUMNS_USER,
  recordNotificationAuditAndOutbox,
  toUuidOrNull,
  unwrapReturningRows,
  upsertAllUserNotificationsReadSql,
  upsertUserNotificationDismissSql,
  upsertUserNotificationReadSql,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-repositories/manager-communication-notification-center-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerNotificationDomain } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-domain/manager-communication-notification-center.domain.js';
import type {
  ManagerNotificationActorContext,
  ManagerNotificationClearAllResult,
  ManagerNotificationDismissResult,
  ManagerNotificationRow,
  ManagerNotificationWriteInput,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-types/manager-communication-notification-center.types.js';

function requireActorUserId(actor: ManagerNotificationActorContext): string {
  const userId = toUuidOrNull(actor.actorId);
  if (!userId) {
    throw new ManagerCommunicationNotificationUnauthorizedException('Authenticated actor UUID is required');
  }
  return userId;
}

/**
 * [Scope: TENANT_DB] manager-communication-notification-center write repository.
 */
@Injectable()
export class ManagerCommunicationNotificationCenterRepository {
  async sendNotification(
    manager: EntityManager,
    libraryId: string,
    input: ManagerNotificationWriteInput,
    actor: ManagerNotificationActorContext,
  ): Promise<ManagerNotificationDomain> {
    const id = randomUUID();
    const targetRoles = [...new Set(input.targetRoles.length > 0 ? input.targetRoles : ['MEMBER'])];
    const insertedRaw = await manager.query(
      `INSERT INTO public.admin_notifications (
         id, library_id, branch_id, title, message, category, priority, icon, is_read, revision, target_roles
       ) VALUES (
         $1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7::public.admin_notifications_priority_enum, $8, false, 0, $9::jsonb
       ) RETURNING ${NOTIFICATION_SELECT_COLUMNS}`,
      [
        id,
        libraryId,
        input.branchId,
        input.recipient.slice(0, 160),
        input.message,
        input.type.slice(0, 64),
        input.priority,
        input.channel,
        JSON.stringify(targetRoles),
      ],
    );
    const insertedRow = unwrapReturningRows<ManagerNotificationRow>(insertedRaw)[0];
    if (!insertedRow) {
      throw new ManagerCommunicationNotificationNotFoundException('Notification could not be persisted');
    }
    const domain = ManagerCommunicationNotificationCenterMapper.toDomain(insertedRow, input.channel);
    const channelUpper = input.channel.toUpperCase();
    const recipientVal = input.recipient.trim();
    const memberUuid = recipientVal.toUpperCase() === 'ALL_STUDENTS' ? null : toUuidOrNull(recipientVal);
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
    if (channelUpper === 'WHATSAPP') {
      // MANUAL_FREE_WEB rows are queued for local/web dispatch only; never emit WHATSAPP_LOG.DISPATCHED (AUTO_API_* only).
      if (recipientVal.toUpperCase() === 'ALL_STUDENTS') {
        await manager.query(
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
            LIMIT 500`,
          [libraryId, input.branchId, input.message.slice(0, 2000)],
        );
      } else if (memberUuid || resolvedPhone) {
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
        } else if (resolvedPhone) {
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
      }
    }

    let recipientCount: number | undefined;
    if (recipientVal.toUpperCase() === 'ALL_STUDENTS' && (channelUpper === 'EMAIL' || channelUpper === 'SMS')) {
      const contactColumn = channelUpper === 'EMAIL' ? 'm.email' : 'm.phone';
      const countRows = (await manager.query(
        `SELECT COUNT(*)::int AS "recipientCount"
           FROM public.admin_members m
          WHERE m.library_id = $1::uuid AND m.branch_id = $2::uuid
            AND m.deleted_at IS NULL AND m.status::text = 'ACTIVE'
            AND NULLIF(BTRIM(COALESCE(${contactColumn}, '')), '') IS NOT NULL`,
        [libraryId, input.branchId],
      )) as Array<{ recipientCount?: number | string }>;
      const parsedCount = Number(countRows[0]?.recipientCount ?? 0);
      recipientCount = Number.isFinite(parsedCount) ? parsedCount : 0;
    }

    const meta = {
      notificationId: domain.id, branchId: domain.branchId, category: domain.category,
      priority: domain.priority, channel: domain.channel, channels: [channelUpper], targetRoles,
      ...(typeof recipientCount === 'number' ? { recipientCount } : {}),
    };
    const outboxPayload = {
      ...meta, title: domain.title, body: domain.message, message: domain.message,
      ...(resolvedPhone ? { recipientPhone: resolvedPhone } : {}),
      ...(resolvedEmail ? { recipientEmail: resolvedEmail } : {}),
      ...(input.deviceToken ? { deviceToken: input.deviceToken } : {}),
    };

    await recordNotificationAuditAndOutbox(manager, {
      actor,
      libraryId,
      operation: 'NOTIFICATION_CREATED',
      eventType: MANAGER_NOTIFICATION_CENTER_EVENTS.CREATED,
      resourceId: domain.id,
      aggregateId: domain.id,
      detail: `Created notification via ${domain.channel} (${domain.category})`,
      newValue: { ...meta, isRead: domain.isRead, revision: domain.revision },
      payload: outboxPayload,
    });
    return typeof recipientCount === 'number' ? { ...domain, recipientCount } : domain;
  }

  async markRead(
    manager: EntityManager,
    libraryId: string,
    id: string,
    actor: ManagerNotificationActorContext,
    isRead = true,
  ): Promise<ManagerNotificationDomain> {
    const userId = requireActorUserId(actor);
    let current: { id: string; branchId: string | null; isRead: boolean; revision: number };
    try {
      current = await lockOwnedNotification(manager, libraryId, id, actor, true, userId);
    } catch (err) {
      if (err instanceof ManagerCommunicationNotificationNotFoundException) {
        const noticeRows = (await manager.query(
          `SELECT an.id, an.branch_id AS "branchId", an.title, an.message, 'Platform Notice'::text AS category,
                  CASE UPPER(COALESCE(an.priority::text, 'MEDIUM'))
                    WHEN 'URGENT' THEN 'URGENT'
                    WHEN 'HIGH' THEN 'HIGH'
                    WHEN 'LOW' THEN 'LOW'
                    ELSE 'MEDIUM'
                  END AS priority,
                  'In-App'::text AS icon, '/manager/communication/notification-center'::text AS "actionLink",
                  $3::boolean AS "isRead", an.revision,
                  COALESCE(an.target_roles, '["ADMIN","MANAGER"]'::jsonb) AS "targetRoles",
                  an.created_at::text AS "createdAt"
             FROM public.admin_notices an
            WHERE an.library_id = $1::uuid AND an.id = $2::uuid AND an.deleted_at IS NULL
              AND UPPER(COALESCE(an.status, 'PUBLISHED')) = 'PUBLISHED'
              AND COALESCE(an.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["MANAGER"]'::jsonb
              AND ($4::uuid IS NULL OR an.branch_id = $4::uuid OR an.branch_id IS NULL)
            LIMIT 1`,
          [libraryId, id, isRead, actor.actorBranchId ?? null],
        )) as ManagerNotificationRow[];
        const notice = noticeRows[0];
        if (!notice) throw err;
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
      throw err;
    }
    if (current.isRead === isRead) {
      const existingRaw = await manager.query(
        `SELECT ${NOTIFICATION_SELECT_COLUMNS_USER} FROM public.admin_notifications n
           LEFT JOIN public.admin_notification_reads nr ON nr.notification_id = n.id AND nr.user_id = $3::uuid
          WHERE n.library_id = $1::uuid AND n.id = $2::uuid AND n.deleted_at IS NULL AND nr.dismissed_at IS NULL`,
        [libraryId, id, userId],
      );
      const existingRow = unwrapReturningRows<ManagerNotificationRow>(existingRaw)[0];
      if (!existingRow) throw new ManagerCommunicationNotificationNotFoundException('Notification not found');
      return ManagerCommunicationNotificationCenterMapper.toDomain(existingRow);
    }

    const updatedRaw = await upsertUserNotificationReadSql(manager, libraryId, id, userId, isRead);
    const row = unwrapReturningRows<ManagerNotificationRow>(updatedRaw)[0];
    if (!row) throw new ManagerCommunicationNotificationNotFoundException('Notification not found');
    const domain = ManagerCommunicationNotificationCenterMapper.toDomain(row);

    await recordNotificationAuditAndOutbox(manager, {
      actor,
      libraryId,
      operation: isRead ? 'NOTIFICATION_MARKED_READ' : 'NOTIFICATION_MARKED_UNREAD',
      eventType: isRead ? MANAGER_NOTIFICATION_CENTER_EVENTS.READ : MANAGER_NOTIFICATION_CENTER_EVENTS.UNREAD,
      resourceId: domain.id,
      aggregateId: domain.id,
      detail: isRead ? 'Marked notification as read' : 'Marked notification as unread',
      oldValue: { isRead: current.isRead, revision: current.revision, branchId: current.branchId },
      newValue: { isRead: domain.isRead, revision: domain.revision, branchId: domain.branchId, category: domain.category, priority: domain.priority },
      payload: { notificationId: domain.id, branchId: domain.branchId, isRead, revision: domain.revision },
    });
    return domain;
  }

  async clearAll(
    manager: EntityManager,
    libraryId: string,
    branchId: string | undefined,
    actor: ManagerNotificationActorContext,
  ): Promise<ManagerNotificationClearAllResult> {
    const userId = requireActorUserId(actor);
    const updatedRaw = await upsertAllUserNotificationsReadSql(manager, libraryId, userId, branchId);
    const affectedCount = unwrapReturningRows<{ id: string }>(updatedRaw).length;

    if (affectedCount > 0) {
      await recordNotificationAuditAndOutbox(manager, {
        actor,
        libraryId,
        operation: 'NOTIFICATIONS_ALL_READ',
        eventType: MANAGER_NOTIFICATION_CENTER_EVENTS.ALL_READ,
        resourceId: branchId ?? libraryId,
        aggregateId: branchId ?? libraryId,
        detail: `Marked ${affectedCount} unread notifications as read`,
        newValue: { branchId: branchId ?? null, affectedCount },
        payload: { branchId: branchId ?? null, affectedCount },
      });
    }
    return { cleared: true, affectedCount };
  }

  async dismissNotification(
    manager: EntityManager,
    libraryId: string,
    id: string,
    actor: ManagerNotificationActorContext,
  ): Promise<ManagerNotificationDismissResult> {
    const userId = requireActorUserId(actor);
    const current = await lockOwnedNotification(manager, libraryId, id, actor, true, userId);
    const updatedRaw = await upsertUserNotificationDismissSql(manager, libraryId, id, userId);
    const updated = unwrapReturningRows<{ id: string }>(updatedRaw);
    if (!updated[0]) throw new ManagerCommunicationNotificationNotFoundException('Notification not found');

    await recordNotificationAuditAndOutbox(manager, {
      actor,
      libraryId,
      operation: 'NOTIFICATION_DISMISSED',
      eventType: MANAGER_NOTIFICATION_CENTER_EVENTS.DISMISSED,
      resourceId: updated[0].id,
      aggregateId: updated[0].id,
      detail: 'Dismissed notification for user',
      oldValue: { deletedAt: null, revision: current.revision },
      newValue: { deleted: true, revision: current.revision },
      payload: { notificationId: updated[0].id, branchId: current.branchId },
    });
    return { deleted: true, id: updated[0].id };
  }
}
