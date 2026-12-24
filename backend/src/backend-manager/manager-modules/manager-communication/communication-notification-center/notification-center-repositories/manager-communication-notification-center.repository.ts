// RESPONSIBILITY: Parameterized SQL write repository with locking, audit logs, and outbox events for admin_notifications.
// FLOW: service -> ManagerCommunicationNotificationCenterRepository -> PostgreSQL (admin_notifications, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { MANAGER_NOTIFICATION_CENTER_EVENTS } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-constants/manager-communication-notification-center.constants.js';
import { ManagerCommunicationNotificationNotFoundException } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-exceptions/manager-communication-notification-center.exceptions.js';
import { ManagerCommunicationNotificationCenterMapper } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-mappers/manager-communication-notification-center.mapper.js';
import {
  lockOwnedNotification,
  NOTIFICATION_SELECT_COLUMNS,
  recordNotificationAuditAndOutbox,
  unwrapReturningRows,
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
    const insertedRaw = await manager.query(
      `INSERT INTO public.admin_notifications (
         id, library_id, branch_id, title, message, category, priority, icon, is_read, revision
       ) VALUES (
         $1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7::public.admin_notifications_priority_enum, $8, false, 0
       ) RETURNING ${NOTIFICATION_SELECT_COLUMNS}`,
      [id, libraryId, input.branchId, input.recipient.slice(0, 160), input.message, input.type.slice(0, 64), input.priority, input.channel],
    );
    const domain = ManagerCommunicationNotificationCenterMapper.toDomain(
      unwrapReturningRows<ManagerNotificationRow>(insertedRaw)[0],
      input.channel,
    );
    const meta = { notificationId: domain.id, branchId: domain.branchId, category: domain.category, priority: domain.priority, channel: domain.channel };

    await recordNotificationAuditAndOutbox(manager, {
      actor,
      libraryId,
      operation: 'NOTIFICATION_CREATED',
      eventType: MANAGER_NOTIFICATION_CENTER_EVENTS.CREATED,
      resourceId: domain.id,
      aggregateId: domain.id,
      detail: `Created notification via ${domain.channel} (${domain.category})`,
      newValue: { ...meta, isRead: domain.isRead, revision: domain.revision },
      payload: meta,
    });
    return domain;
  }

  async markRead(
    manager: EntityManager,
    libraryId: string,
    id: string,
    actor: ManagerNotificationActorContext,
  ): Promise<ManagerNotificationDomain> {
    const current = await lockOwnedNotification(manager, libraryId, id, actor);
    const updatedRaw = await manager.query(
      `UPDATE public.admin_notifications
          SET is_read = true, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        RETURNING ${NOTIFICATION_SELECT_COLUMNS}`,
      [libraryId, id],
    );
    const row = unwrapReturningRows<ManagerNotificationRow>(updatedRaw)[0];
    if (!row) throw new ManagerCommunicationNotificationNotFoundException('Notification not found');
    const domain = ManagerCommunicationNotificationCenterMapper.toDomain(row);

    await recordNotificationAuditAndOutbox(manager, {
      actor,
      libraryId,
      operation: 'NOTIFICATION_MARKED_READ',
      eventType: MANAGER_NOTIFICATION_CENTER_EVENTS.READ,
      resourceId: domain.id,
      aggregateId: domain.id,
      detail: 'Marked notification as read',
      oldValue: { isRead: current.isRead, revision: current.revision },
      newValue: { isRead: domain.isRead, revision: domain.revision },
      payload: { notificationId: domain.id, branchId: domain.branchId, isRead: true, revision: domain.revision },
    });
    return domain;
  }

  async clearAll(
    manager: EntityManager,
    libraryId: string,
    branchId: string | undefined,
    actor: ManagerNotificationActorContext,
  ): Promise<ManagerNotificationClearAllResult> {
    const params: unknown[] = [libraryId];
    const branchClause = branchId ? ` AND branch_id = $2::uuid` : '';
    if (branchId) params.push(branchId);

    const updatedRaw = await manager.query(
      `UPDATE public.admin_notifications
          SET is_read = true, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND deleted_at IS NULL AND is_read = false
          AND COALESCE(target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["MANAGER"]'::jsonb${branchClause}
        RETURNING id`,
      params,
    );
    const affectedCount = unwrapReturningRows<{ id: string }>(updatedRaw).length;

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
    return { cleared: true, affectedCount };
  }

  async dismissNotification(
    manager: EntityManager,
    libraryId: string,
    id: string,
    actor: ManagerNotificationActorContext,
  ): Promise<ManagerNotificationDismissResult> {
    const current = await lockOwnedNotification(manager, libraryId, id, actor);
    const updatedRaw = await manager.query(
      `UPDATE public.admin_notifications
          SET deleted_at = NOW(), revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        RETURNING id`,
      [libraryId, id],
    );
    const updated = unwrapReturningRows<{ id: string }>(updatedRaw);
    if (!updated[0]) throw new ManagerCommunicationNotificationNotFoundException('Notification not found');

    await recordNotificationAuditAndOutbox(manager, {
      actor,
      libraryId,
      operation: 'NOTIFICATION_DISMISSED',
      eventType: MANAGER_NOTIFICATION_CENTER_EVENTS.DISMISSED,
      resourceId: updated[0].id,
      aggregateId: updated[0].id,
      detail: 'Dismissed notification (soft delete)',
      oldValue: { deletedAt: null, revision: current.revision },
      newValue: { deleted: true, revision: current.revision + 1 },
      payload: { notificationId: updated[0].id, branchId: current.branchId },
    });
    return { deleted: true, id: updated[0].id };
  }
}
