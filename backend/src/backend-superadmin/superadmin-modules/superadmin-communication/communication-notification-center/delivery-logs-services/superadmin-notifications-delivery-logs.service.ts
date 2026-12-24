// RESPONSIBILITY: Application service for notifications-delivery-logs (notifications delivery logs): orchestrates SuperadminNotificationsDeliveryLogsRepository; owns no SQL (Rule 7).
// FLOW: SuperadminNotificationsDeliveryLogsController -> SuperadminNotificationsDeliveryLogsService -> SuperadminNotificationsDeliveryLogsRepository

import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SuperadminNotificationsDeliveryLogsInternalException,
  SuperadminNotificationsDeliveryLogsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/delivery-logs-exceptions/superadmin-notifications-delivery-logs-exceptions.js';
import { SuperadminNotificationsDeliveryLogsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/delivery-logs-repositories/superadmin-notifications-delivery-logs.repository.js';

export interface NotificationDeliveryLogRecord {
  readonly id: string;
  readonly channel: 'EMAIL' | 'SMS' | 'WHATSAPP';
  readonly recipient: string;
  readonly status: 'DELIVERED' | 'SENT' | 'PENDING' | 'FAILED' | 'BOUNCED';
  readonly sentAt: string;
}

export const NotificationDeliveryLogFilterSchema = z
  .object({
    channel: z.enum(['ALL', 'EMAIL', 'SMS', 'WHATSAPP']).optional(),
    status: z.enum(['DELIVERED', 'SENT', 'PENDING', 'FAILED', 'BOUNCED']).optional(),
    page: z.coerce.number().int().min(1).max(1000).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();

/**
 * superadmin-notifications-delivery-logs.service implementation.
 */
@Injectable()
export class SuperadminNotificationsDeliveryLogsService {
  constructor(private readonly repo: SuperadminNotificationsDeliveryLogsRepository) {}

  private assertRepository(): SuperadminNotificationsDeliveryLogsRepository {
    if (!this.repo) {
      throw new SuperadminNotificationsDeliveryLogsInternalException(
        'NOTIFICATIONS.DELIVERY_LOGS.REPOSITORY_UNAVAILABLE',
        'Notification delivery logs repository is not registered.',
      );
    }
    return this.repo;
  }

  async list(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    channel?: string,
    rawFilter: unknown = {},
  ): Promise<{ readonly total: number; readonly items: NotificationDeliveryLogRecord[] }> {
    assertSuperadminActor(actor, 'superadmin.notifications.delivery_logs.view', 'NOTIFICATIONS.DELIVERY_LOGS.FORBIDDEN');
    const mergedFilter = {
      ...(typeof rawFilter === 'object' && rawFilter !== null ? rawFilter : {}),
      ...(channel ? { channel } : {}),
    };
    const parsed = NotificationDeliveryLogFilterSchema.safeParse(mergedFilter);
    if (!parsed.success) {
      const msg = parsed.error.issues.map((i) => `${i.path.join('.') || 'filter'}: ${i.message}`).join('; ') || 'Invalid delivery log filter.';
      throw new SuperadminNotificationsDeliveryLogsValidationException(
        'NOTIFICATIONS.DELIVERY_LOGS.INVALID_FILTER',
        msg,
      );
    }
    return this.assertRepository().findByFilterAsync(parsed.data);
  }
}
