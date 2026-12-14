// RESPONSIBILITY: Application service for notifications-usage: orchestrates SuperadminNotificationsUsageRepository; owns no SQL (Rule 7).
// FLOW: SuperadminNotificationsUsageController -> SuperadminNotificationsUsageService -> SuperadminNotificationsUsageRepository

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  SuperadminNotificationsUsageRepository,
  type NotificationChannelUsageRecord,
  type NotificationUsageFilter,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/usage-repositories/superadmin-notifications-usage.repository.js';
import { SuperadminNotificationsUsageValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/usage-exceptions/superadmin-notifications-usage-exceptions.js';

export type NotificationChannelUsageSummary = NotificationChannelUsageRecord;

/**
 * superadmin-notifications-usage.service implementation.
 */
@Injectable()
export class SuperadminNotificationsUsageService {
  constructor(private readonly repo: SuperadminNotificationsUsageRepository) {}

  /**
   * @description Executes getUsage operation against authoritative delivery log persistence.
   * @param actor Verified superadmin actor context.
   * @param filter Optional day-window filter.
   * @returns Aggregated notification channel usage summary.
   */
  async getUsage(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    filter: NotificationUsageFilter = {},
  ): Promise<NotificationChannelUsageSummary> {
    assertSuperadminActor(actor, 'superadmin.notifications.usage.view', 'NOTIFICATIONS.USAGE.FORBIDDEN');

    if (filter.days !== undefined && (!Number.isInteger(filter.days) || filter.days < 1 || filter.days > 365)) {
      throw new SuperadminNotificationsUsageValidationException(
        'NOTIFICATIONS.USAGE.VALIDATION_FAILED',
        'days must be an integer between 1 and 365.',
      );
    }

    if (typeof this.repo.getUsageAnalyticsAsync === 'function') {
      return this.repo.getUsageAnalyticsAsync(filter);
    }
    return this.repo.getSummaryAsync(filter);
  }

  /**
   * @description Lists target library accounts from PostgreSQL for notification dispatch targeting.
   */
  async getAccounts(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.notifications.usage.view', 'NOTIFICATIONS.USAGE.FORBIDDEN');
    return this.repo.listTargetAccountsAsync();
  }
}
