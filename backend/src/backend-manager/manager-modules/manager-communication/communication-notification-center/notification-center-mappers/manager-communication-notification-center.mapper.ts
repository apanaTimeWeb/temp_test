// RESPONSIBILITY: Pure domain-persistence mapper for manager-communication-notification-center (Rule 89).
// FLOW: repositories | services -> ManagerCommunicationNotificationCenterMapper -> domain records

import {
  MANAGER_NOTIFICATION_CHANNELS,
  type ManagerNotificationChannel,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-constants/manager-communication-notification-center.constants.js';

import type { ManagerNotificationDomain } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-domain/manager-communication-notification-center.domain.js';
import type { ManagerNotificationRow } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-types/manager-communication-notification-center.types.js';

const CHANNEL_SET = new Set<string>(MANAGER_NOTIFICATION_CHANNELS);

function resolveChannel(icon: string | null, fallback: ManagerNotificationChannel = 'WhatsApp'): ManagerNotificationChannel {
  if (icon && CHANNEL_SET.has(icon)) {
    return icon as ManagerNotificationChannel;
  }
  return fallback;
}

export class ManagerCommunicationNotificationCenterMapper {
  static toDomain(row: ManagerNotificationRow, fallbackChannel: ManagerNotificationChannel = 'WhatsApp'): ManagerNotificationDomain {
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
      recipient: row.title,
      channel: resolveChannel(row.icon, fallbackChannel),
      // FE history grid/modal contract currently renders Delivery chip strictly on 'Delivered' (admin_notifications lacks delivery_status column).
      status: 'Delivered',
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
    };
  }
}
