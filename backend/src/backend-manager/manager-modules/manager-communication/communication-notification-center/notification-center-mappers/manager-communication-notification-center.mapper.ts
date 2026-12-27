// RESPONSIBILITY: Pure domain-persistence mapper for manager-communication-notification-center (Rule 89).
// FLOW: repositories | services -> ManagerCommunicationNotificationCenterMapper -> domain records

import {
  MANAGER_NOTIFICATION_CHANNELS,
  type ManagerNotificationDisplayChannel,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-constants/manager-communication-notification-center.constants.js';

import type { ManagerNotificationDomain } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-domain/manager-communication-notification-center.domain.js';
import type { ManagerNotificationRow } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-types/manager-communication-notification-center.types.js';

const CHANNEL_SET = new Set<string>(MANAGER_NOTIFICATION_CHANNELS);

function resolveChannel(
  icon: string | null,
  fallback: ManagerNotificationDisplayChannel = 'In-App',
): ManagerNotificationDisplayChannel {
  if (icon && CHANNEL_SET.has(icon)) {
    return icon as ManagerNotificationDisplayChannel;
  }
  return fallback;
}

export class ManagerCommunicationNotificationCenterMapper {
  static toDomain(
    row: ManagerNotificationRow,
    fallbackChannel: ManagerNotificationDisplayChannel = 'In-App',
  ): ManagerNotificationDomain {
    return {
      id: row.id,
      branchId: row.branchId,
      title: row.title,
      message: row.message,
      category: row.category,
      priority: row.priority,
      icon: row.icon,
      actionLink: row.actionLink,
      isRead: Boolean(row.isRead),
      revision: Number(row.revision ?? 0),
      createdAt: row.createdAt,
      ...(Array.isArray(row.targetRoles) ? { targetRoles: row.targetRoles } : {}),
      recipient: row.title,
      channel: resolveChannel(row.icon, fallbackChannel),
      // Honest delivery state: admin_notifications stores in-app persistence only; external delivery is queued via outbox.
      status: 'Queued',
    };
  }

  static toEntity(domain: Partial<ManagerNotificationDomain>): Record<string, unknown> {
    return {
      id: domain.id,
      branch_id: domain.branchId,
      title: domain.title,
      message: domain.message,
      category: domain.category,
      priority: domain.priority,
      icon: domain.icon ?? null,
      action_link: domain.actionLink ?? null,
      is_read: domain.isRead ?? false,
      revision: domain.revision ?? 0,
      ...(domain.targetRoles ? { target_roles: domain.targetRoles } : {}),
    };
  }
}
