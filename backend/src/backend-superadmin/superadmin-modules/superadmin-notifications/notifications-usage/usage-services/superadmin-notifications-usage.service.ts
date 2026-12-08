// FLOW: Controller -> Service -> Repository
import { ForbiddenException, Injectable, Optional } from '@nestjs/common';
import { SuperadminNotificationsUsageRepository } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-usage/usage-repositories/superadmin-notifications-usage.repository.js';

export interface NotificationChannelUsageSummary {
  readonly emailSent: number;
  readonly smsSent: number;
  readonly whatsappSent: number;
  readonly deliveryRatePercent: number;
  readonly generatedAt: string;
}

/**
 * superadmin-notifications-usage.service implementation.
 */
@Injectable()
export class SuperadminNotificationsUsageService {
  private readonly repo: SuperadminNotificationsUsageRepository;

  constructor(@Optional() repository?: SuperadminNotificationsUsageRepository) {
    this.repo = repository ?? new SuperadminNotificationsUsageRepository();
  }

  getUsage(actor: { actorId: string; roleId: string; permissions: readonly string[] }): NotificationChannelUsageSummary {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.notifications.usage.view')) {
      throw new ForbiddenException('NOTIFICATIONS.USAGE.FORBIDDEN');
    }
    return this.repo.getSummary();
  }
}
