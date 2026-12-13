// RESPONSIBILITY: Application service for notifications-templates (notifications templates): orchestrates SuperadminNotificationsTemplatesRepository; owns no SQL (Rule 7).
// FLOW: SuperadminNotificationsTemplatesCommandController | SuperadminNotificationsTemplatesQueryController -> SuperadminNotificationsTemplatesService -> SuperadminNotificationsTemplatesRepository

import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SuperadminNotificationsTemplatesConflictException,
  SuperadminNotificationsTemplatesInternalException,
  SuperadminNotificationsTemplatesValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-exceptions/superadmin-notifications-templates-exceptions.js';
import { SuperadminNotificationsTemplatesRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-repositories/superadmin-notifications-templates.repository.js';

export const SuperadminNotificationTemplateUpdateSchema = z
  .object({
    id: z.string().trim().min(1).max(128),
    name: z.string().trim().min(3).max(160),
    description: z.string().trim().min(5).max(1000),
    defaultPriority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']),
  })
  .strict();

export interface NotificationTemplateRecord {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly defaultPriority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  readonly updatedAt: string;
}

/**
 * superadmin-notifications-templates.service implementation.
 */
@Injectable()
export class SuperadminNotificationsTemplatesService {
  constructor(private readonly repo: SuperadminNotificationsTemplatesRepository) {}

  private assertRepository(): SuperadminNotificationsTemplatesRepository {
    if (!this.repo) {
      throw new SuperadminNotificationsTemplatesInternalException(
        'NOTIFICATIONS.TEMPLATES.REPOSITORY_UNAVAILABLE',
        'Notification templates repository is not registered.',
      );
    }
    return this.repo;
  }

  seed(items: readonly NotificationTemplateRecord[]): void {
    this.assertRepository().seed(items);
  }

  async list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.notifications.templates.view', 'NOTIFICATIONS.TEMPLATES.FORBIDDEN');
    const items = await this.assertRepository().findAllAsync();
    return { total: items.length, items };
  }

  async upsert(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    assertSuperadminActor(actor, 'superadmin.notifications.templates.update', 'NOTIFICATIONS.TEMPLATES.FORBIDDEN');
    const parsed = SuperadminNotificationTemplateUpdateSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminNotificationsTemplatesValidationException(
        'NOTIFICATIONS.TEMPLATES.INVALID_REQUEST',
        parsed.error.message,
      );
    }
    const record: NotificationTemplateRecord = { ...parsed.data, updatedAt: new Date().toISOString() };
    return this.assertRepository().saveAsync(record);
  }

  async upsertById(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    pathId: string,
    rawInput: unknown,
  ) {
    assertSuperadminActor(actor, 'superadmin.notifications.templates.update', 'NOTIFICATIONS.TEMPLATES.FORBIDDEN');
    const cleanId = pathId.trim();
    if (!cleanId) {
      throw new SuperadminNotificationsTemplatesValidationException(
        'NOTIFICATIONS.TEMPLATES.INVALID_ID',
        'Template id must be non-empty.',
      );
    }
    const bodyObj = rawInput && typeof rawInput === 'object' ? (rawInput as Record<string, unknown>) : {};
    if (typeof bodyObj.id === 'string' && bodyObj.id.trim() !== cleanId) {
      throw new SuperadminNotificationsTemplatesConflictException(
        'NOTIFICATIONS.TEMPLATES.ID_MISMATCH',
        `Path id ${cleanId} does not match body id ${bodyObj.id}.`,
      );
    }
    return this.upsert(actor, { ...bodyObj, id: cleanId });
  }
}
