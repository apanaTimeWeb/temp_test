// RESPONSIBILITY: Application service for notifications-overview-dispatch (notifications overview dispatch): orchestrates SuperadminNotificationsOverviewDispatchReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminNotificationsOverviewDispatchCommandController | SuperadminNotificationsOverviewDispatchQueryController -> SuperadminNotificationsOverviewDispatchService -> SuperadminNotificationsOverviewDispatchReadRepository

import { randomUUID } from 'node:crypto';

import { BadRequestException, Injectable, NotFoundException, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminNotificationsOverviewDispatchReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-overview-dispatch/overview-dispatch-repositories/superadmin-notifications-overview-dispatch-read.repository.js';

export const SuperadminNotificationDispatchSchema = z
  .object({
    category: z.enum([
      'ADMIN_INVITATION',
      'WELCOME_MESSAGE',
      'SUBSCRIPTION_EXPIRY_REMINDER',
      'PAYMENT_REMINDER',
      'FAILED_PAYMENT_NOTIFICATION',
      'BRANCH_CREATION_CONFIRMATION',
      'MAINTENANCE_ALERT',
      'SYSTEM_OUTAGE_NOTIFICATION',
      'SECURITY_ALERT',
      'PRODUCT_ANNOUNCEMENT',
    ]),
    title: z.string().trim().min(3).max(150),
    message: z.string().trim().min(10).max(2000),
    targetScope: z.enum(['GLOBAL', 'ACCOUNT_SPECIFIC', 'BRANCH_SPECIFIC', 'ROLE_SPECIFIC']),
    targetAccountId: z.string().optional().nullable(),
    targetRole: z
      .enum(['SUPERADMIN', 'LIBRARY_ADMIN', 'BRANCH_MANAGER', 'STAFF', 'MEMBER', 'ALL_ROLES'])
      .default('ALL_ROLES'),
    channels: z.array(z.enum(['EMAIL', 'SMS', 'WHATSAPP'])).min(1),
    priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']).default('NORMAL'),
  })
  .strict();

import type { NotificationDispatchRecord } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-overview-dispatch/overview-dispatch-types/superadmin-notifications-overview-dispatch-record.types.js';
export type { NotificationDispatchRecord };

/**
 * superadmin-notifications-overview-dispatch.service implementation.
 */
@Injectable()
export class SuperadminNotificationsOverviewDispatchService {
  private readonly repo: SuperadminNotificationsOverviewDispatchReadRepository;

  constructor(@Optional() repository?: SuperadminNotificationsOverviewDispatchReadRepository) {
    this.repo = repository ?? new SuperadminNotificationsOverviewDispatchReadRepository();
  }

  private assertAuth(actor: { actorId: string; roleId: string; permissions: readonly string[] }, perm: string) {
    assertSuperadminActor(actor, perm, 'NOTIFICATIONS.DISPATCH.FORBIDDEN');
  }

  /**
   * @description Executes list operation.
   * @returns Promise resolving to the operation result.
   */
  async list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    this.assertAuth(actor, 'superadmin.notifications.dispatch.view');
    const items = await this.repo.findAllAsync();
    return { total: items.length, items };
  }

  /**
   * @description Executes dispatch operation.
   * @returns Promise resolving to the operation result.
   */
  async dispatch(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    this.assertAuth(actor, 'superadmin.notifications.dispatch.create');
    const parsed = SuperadminNotificationDispatchSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const record: NotificationDispatchRecord = {
      id: randomUUID(),
      category: parsed.data.category,
      title: parsed.data.title,
      targetScope: parsed.data.targetScope,
      channels: parsed.data.channels,
      priority: parsed.data.priority,
      status: 'DISPATCHED',
      createdAt: new Date().toISOString(),
    };
    return this.repo.saveAsync(record);
  }

  async retry(actor: { actorId: string; roleId: string; permissions: readonly string[] }, id: string) {
    this.assertAuth(actor, 'superadmin.notifications.dispatch.create');
    const existing = await this.repo.findByIdAsync(id);
    if (!existing) throw new NotFoundException(`NOTIFICATIONS.DISPATCH.NOT_FOUND:${id}`);
    const retried: NotificationDispatchRecord = {
      ...existing,
      status: 'DISPATCHED',
    };
    return this.repo.saveAsync(retried);
  }
}
