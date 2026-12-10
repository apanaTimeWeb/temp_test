// RESPONSIBILITY: Superadmin PostgreSQL repository for superadmin-notifications-delivery-logs.repository.
// FLOW: Service -> Repository -> Database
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

  seed(items: readonly NotificationDeliveryLogEntityRecord[]): void {
    this.logs = [...items];
  }

  findByChannel(channel?: string): NotificationDeliveryLogEntityRecord[] {
    return channel && channel !== 'ALL'
      ? this.logs.filter((l) => l.channel === channel)
      : [...this.logs];
  }
}
