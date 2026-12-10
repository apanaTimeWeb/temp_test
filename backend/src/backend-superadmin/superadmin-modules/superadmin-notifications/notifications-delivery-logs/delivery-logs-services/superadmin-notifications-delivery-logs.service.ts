// RESPONSIBILITY: Application service for notifications-delivery-logs (notifications delivery logs): orchestrates SuperadminNotificationsDeliveryLogsRepository; owns no SQL (Rule 7).
// FLOW: SuperadminNotificationsDeliveryLogsController -> SuperadminNotificationsDeliveryLogsService -> SuperadminNotificationsDeliveryLogsRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminNotificationsDeliveryLogsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-delivery-logs/delivery-logs-repositories/superadmin-notifications-delivery-logs.repository.js';

export interface NotificationDeliveryLogRecord {
  readonly id: string;
  readonly channel: 'EMAIL' | 'SMS' | 'WHATSAPP';
  readonly recipient: string;
  readonly status: 'DELIVERED' | 'SENT' | 'PENDING' | 'FAILED' | 'BOUNCED';
  readonly sentAt: string;
}

/**
 * superadmin-notifications-delivery-logs.service implementation.
 */
@Injectable()
export class SuperadminNotificationsDeliveryLogsService {
  private readonly repo: SuperadminNotificationsDeliveryLogsRepository;

  constructor(@Optional() repository?: SuperadminNotificationsDeliveryLogsRepository) {
    this.repo = repository ?? new SuperadminNotificationsDeliveryLogsRepository();
  }

  /**
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(items: readonly NotificationDeliveryLogRecord[]): void {
    this.repo.seed(items);
  }

  /**
   * @description Executes list operation.
   * @returns Operation result.
   */
  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }, channel?: string) {
    assertSuperadminActor(actor, 'superadmin.notifications.delivery_logs.view', 'NOTIFICATIONS.DELIVERY_LOGS.FORBIDDEN');
    const items = this.repo.findByChannel(channel);
    return { total: items.length, items };
  }
}
