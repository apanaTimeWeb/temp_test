// RESPONSIBILITY: Application service for notifications-templates (notifications templates): orchestrates SuperadminNotificationsTemplatesRepository; owns no SQL (Rule 7).
// FLOW: SuperadminNotificationsTemplatesCommandController | SuperadminNotificationsTemplatesQueryController -> SuperadminNotificationsTemplatesService -> SuperadminNotificationsTemplatesRepository

import { BadRequestException, Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminNotificationsTemplatesRepository } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-templates/templates-repositories/superadmin-notifications-templates.repository.js';

export const SuperadminNotificationTemplateUpdateSchema = z
  .object({
    id: z.string().trim().min(1),
    name: z.string().trim().min(3),
    description: z.string().trim().min(5),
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
  private readonly repo: SuperadminNotificationsTemplatesRepository;

  constructor(@Optional() repository?: SuperadminNotificationsTemplatesRepository) {
    this.repo = repository ?? new SuperadminNotificationsTemplatesRepository();
  }

  /**
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(items: readonly NotificationTemplateRecord[]): void {
    this.repo.seed(items);
  }

  /**
   * @description Executes list operation.
   * @returns Promise resolving to the operation result.
   */
  async list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.notifications.templates.view', 'NOTIFICATIONS.TEMPLATES.FORBIDDEN');
    const items = await this.repo.findAllAsync();
    return { total: items.length, items };
  }

  /**
   * @description Executes upsert operation.
   * @returns Promise resolving to the operation result.
   */
  async upsert(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    assertSuperadminActor(actor, 'superadmin.notifications.templates.update', 'NOTIFICATIONS.TEMPLATES.FORBIDDEN');
    const parsed = SuperadminNotificationTemplateUpdateSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const record: NotificationTemplateRecord = { ...parsed.data, updatedAt: new Date().toISOString() };
    return this.repo.saveAsync(record);
  }
}
