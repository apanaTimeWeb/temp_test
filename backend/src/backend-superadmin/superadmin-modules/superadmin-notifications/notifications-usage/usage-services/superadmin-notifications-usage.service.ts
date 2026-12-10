// RESPONSIBILITY: Superadmin application service for superadmin-notifications-usage.service.
// FLOW: Controller -> Service -> Repository
import { Injectable, Optional } from '@nestjs/common';
import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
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
    assertSuperadminActor(actor, 'superadmin.notifications.usage.view', 'NOTIFICATIONS.USAGE.FORBIDDEN');
    return this.repo.getSummary();
  }
}
