// RESPONSIBILITY: Application service for notifications-overview-dispatch (notifications overview dispatch): orchestrates SuperadminNotificationsOverviewDispatchReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminNotificationsOverviewDispatchCommandController | SuperadminNotificationsOverviewDispatchQueryController -> SuperadminNotificationsOverviewDispatchService -> SuperadminNotificationsOverviewDispatchReadRepository

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SuperadminNotificationsOverviewDispatchInternalException,
  SuperadminNotificationsOverviewDispatchNotFoundException,
  SuperadminNotificationsOverviewDispatchValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-exceptions/superadmin-notifications-overview-dispatch-exceptions.js';
import { SuperadminNotificationsOverviewDispatchReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-repositories/superadmin-notifications-overview-dispatch-read.repository.js';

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
    targetAccountId: z.string().trim().min(1).optional().nullable(),
    targetRole: z
      .enum(['SUPERADMIN', 'LIBRARY_ADMIN', 'BRANCH_MANAGER', 'STAFF', 'MEMBER', 'ALL_ROLES'])
      .default('ALL_ROLES'),
    channels: z.array(z.enum(['EMAIL', 'SMS', 'WHATSAPP'])).min(1),
    priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']).default('NORMAL'),
  })
  .strict()
  .superRefine((val, ctx) => {
    if ((val.targetScope === 'ACCOUNT_SPECIFIC' || val.targetScope === 'BRANCH_SPECIFIC') && !val.targetAccountId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['targetAccountId'],
        message: 'targetAccountId is required when targetScope is ACCOUNT_SPECIFIC or BRANCH_SPECIFIC.',
      });
    }
  });

const DispatchIdSchema = z.string().uuid();

import type { NotificationDispatchRecord } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-types/superadmin-notifications-overview-dispatch-record.types.js';
export type { NotificationDispatchRecord };

/**
 * superadmin-notifications-overview-dispatch.service implementation.
 */
@Injectable()
export class SuperadminNotificationsOverviewDispatchService {
  constructor(private readonly repo: SuperadminNotificationsOverviewDispatchReadRepository) {}

  private assertAuth(actor: { actorId: string; roleId: string; permissions: readonly string[] }, perm: string) {
    assertSuperadminActor(actor, perm, 'NOTIFICATIONS.DISPATCH.FORBIDDEN');
  }

  private assertRepository(): SuperadminNotificationsOverviewDispatchReadRepository {
    if (!this.repo) {
      throw new SuperadminNotificationsOverviewDispatchInternalException(
        'NOTIFICATIONS.DISPATCH.REPOSITORY_UNAVAILABLE',
        'Notification dispatch repository is not registered.',
      );
    }
    return this.repo;
  }

  async list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    this.assertAuth(actor, 'superadmin.notifications.dispatch.view');
    const items = await this.assertRepository().findAllAsync();
    return { total: items.length, items };
  }

  async dispatch(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    this.assertAuth(actor, 'superadmin.notifications.dispatch.create');
    const parsed = SuperadminNotificationDispatchSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminNotificationsOverviewDispatchValidationException(
        'NOTIFICATIONS.DISPATCH.INVALID_REQUEST',
        parsed.error.message,
      );
    }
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
    return this.assertRepository().saveAsync(record);
  }

  async retry(actor: { actorId: string; roleId: string; permissions: readonly string[] }, id: string) {
    this.assertAuth(actor, 'superadmin.notifications.dispatch.create');
    const parsedId = DispatchIdSchema.safeParse(id);
    if (!parsedId.success) {
      throw new SuperadminNotificationsOverviewDispatchValidationException(
        'NOTIFICATIONS.DISPATCH.INVALID_ID',
        'Dispatch id must be a valid UUID.',
      );
    }
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(parsedId.data);
    if (!existing) {
      throw new SuperadminNotificationsOverviewDispatchNotFoundException(
        'NOTIFICATIONS.DISPATCH.NOT_FOUND',
        `Notification dispatch ${parsedId.data} was not found.`,
      );
    }
    const retried: NotificationDispatchRecord = {
      ...existing,
      status: 'DISPATCHED',
    };
    return repo.saveAsync(retried);
  }
}
