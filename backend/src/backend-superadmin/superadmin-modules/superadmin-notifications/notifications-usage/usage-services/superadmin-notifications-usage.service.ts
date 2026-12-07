import { ForbiddenException, Injectable } from '@nestjs/common';

export interface NotificationChannelUsageSummary {
  readonly emailSent: number;
  readonly smsSent: number;
  readonly whatsappSent: number;
  readonly deliveryRatePercent: number;
  readonly generatedAt: string;
}

@Injectable()
export class SuperadminNotificationsUsageService {
  getUsage(actor: { actorId: string; roleId: string; permissions: readonly string[] }): NotificationChannelUsageSummary {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.notifications.usage.view')) {
      throw new ForbiddenException('NOTIFICATIONS.USAGE.FORBIDDEN');
    }
    return {
      emailSent: 12450,
      smsSent: 4320,
      whatsappSent: 9810,
      deliveryRatePercent: 98.4,
      generatedAt: new Date().toISOString(),
    };
  }
}
