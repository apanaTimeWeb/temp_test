// RESPONSIBILITY: Domain contracts for manager notification center.
// FLOW: controllers | services | repositories | mappers -> manager-communication-notification-center.domain.ts

import type {
  ManagerNotificationDeliveryStatus,
  ManagerNotificationDisplayChannel,
  ManagerNotificationPriority,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-constants/manager-communication-notification-center.constants.js';

export interface ManagerNotificationDomain {
  readonly id: string;
  readonly branchId: string | null;
  readonly title: string;
  readonly message: string;
  readonly category: string;
  readonly priority: ManagerNotificationPriority | string;
  readonly icon: string | null;
  readonly actionLink: string | null;
  readonly isRead: boolean;
  readonly revision: number;
  readonly createdAt: string;
  readonly targetRoles?: readonly string[];
  readonly recipient: string;
  readonly channel: ManagerNotificationDisplayChannel;
  readonly status: ManagerNotificationDeliveryStatus;
  readonly recipientCount?: number;
  readonly totalEligible?: number;
  readonly truncated?: boolean;
}
