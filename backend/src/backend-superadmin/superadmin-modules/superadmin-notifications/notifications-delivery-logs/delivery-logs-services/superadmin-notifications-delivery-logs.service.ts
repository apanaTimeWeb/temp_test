import { ForbiddenException, Injectable } from '@nestjs/common';

export interface NotificationDeliveryLogRecord {
  readonly id: string;
  readonly channel: 'EMAIL' | 'SMS' | 'WHATSAPP';
  readonly recipient: string;
  readonly status: 'DELIVERED' | 'SENT' | 'PENDING' | 'FAILED' | 'BOUNCED';
  readonly sentAt: string;
}

@Injectable()
export class SuperadminNotificationsDeliveryLogsService {
  private logs: NotificationDeliveryLogRecord[] = [];

  seed(items: readonly NotificationDeliveryLogRecord[]): void {
    this.logs = [...items];
  }

  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }, channel?: string) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.notifications.delivery_logs.view')) {
      throw new ForbiddenException('NOTIFICATIONS.DELIVERY_LOGS.FORBIDDEN');
    }
    const items = channel && channel !== 'ALL' ? this.logs.filter((l) => l.channel === channel) : this.logs;
    return { total: items.length, items };
  }
}
