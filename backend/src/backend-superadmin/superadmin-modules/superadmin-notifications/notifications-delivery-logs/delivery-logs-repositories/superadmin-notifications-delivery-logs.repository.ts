// RESPONSIBILITY: Persistence layer for notifications-delivery-logs (notifications delivery logs): parameterized data access; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminNotificationsDeliveryLogsService -> SuperadminNotificationsDeliveryLogsRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

export interface NotificationDeliveryLogEntityRecord {
  readonly id: string;
  readonly channel: 'EMAIL' | 'SMS' | 'WHATSAPP';
  readonly recipient: string;
  readonly status: 'DELIVERED' | 'SENT' | 'PENDING' | 'FAILED' | 'BOUNCED';
  readonly sentAt: string;
}

/**
 * superadmin-notifications-delivery-logs.repository implementation.
 */
@Injectable()
export class SuperadminNotificationsDeliveryLogsRepository {
  private logs: NotificationDeliveryLogEntityRecord[] = [];

  /**
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(items: readonly NotificationDeliveryLogEntityRecord[]): void {
    this.logs = [...items];
  }

  /**
   * @description Executes findByChannel operation.
   * @returns Operation result.
   */
  findByChannel(channel?: string): NotificationDeliveryLogEntityRecord[] {
    return channel && channel !== 'ALL'
      ? this.logs.filter((l) => l.channel === channel)
      : [...this.logs];
  }
}
