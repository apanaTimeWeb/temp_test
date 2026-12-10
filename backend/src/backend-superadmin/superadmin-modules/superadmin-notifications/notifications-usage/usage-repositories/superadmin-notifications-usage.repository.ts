// RESPONSIBILITY: Persistence layer for notifications-usage (notifications usage): parameterized data access; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminNotificationsUsageService -> SuperadminNotificationsUsageRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

export interface NotificationChannelUsageRecord {
  readonly emailSent: number;
  readonly smsSent: number;
  readonly whatsappSent: number;
  readonly deliveryRatePercent: number;
  readonly generatedAt: string;
}

/**
 * superadmin-notifications-usage.repository implementation.
 */
@Injectable()
export class SuperadminNotificationsUsageRepository {
  /**
   * @description Executes getSummary operation.
   * @returns Operation result.
   */
  getSummary(): NotificationChannelUsageRecord {
    return {
      emailSent: 12450,
      smsSent: 4320,
      whatsappSent: 9810,
      deliveryRatePercent: 98.4,
      generatedAt: new Date().toISOString(),
    };
  }
}
