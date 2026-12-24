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
    testRecipient: z
      .object({
        email: z.string().trim().optional(),
        phone: z.string().trim().optional(),
      })
      .optional()
      .nullable(),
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

import type {
  NotificationDispatchFilter,
  NotificationDispatchRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-types/superadmin-notifications-overview-dispatch-record.types.js';
export type { NotificationDispatchFilter, NotificationDispatchRecord };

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

  async list(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    filter: NotificationDispatchFilter = {},
  ) {
    this.assertAuth(actor, 'superadmin.notifications.dispatch.view');
    const items = await this.assertRepository().findAllAsync(filter);
    return { total: items.length, items };
  }

  async dispatch(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    this.assertAuth(actor, 'superadmin.notifications.dispatch.create');
    const parsed = SuperadminNotificationDispatchSchema.safeParse(rawInput);
    if (!parsed.success) {
      const msg = parsed.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; ') || 'Invalid notification dispatch payload.';
      throw new SuperadminNotificationsOverviewDispatchValidationException(
        'NOTIFICATIONS.DISPATCH.INVALID_REQUEST',
        msg,
      );
    }
    const repo = this.assertRepository();
    const targetAccountId = parsed.data.targetAccountId ?? null;
    const targetAccount =
      targetAccountId && typeof repo.lookupTargetAccountAsync === 'function'
        ? await repo.lookupTargetAccountAsync(targetAccountId)
        : null;
    const nowIso = new Date().toISOString();
    const id = randomUUID();
    const record: NotificationDispatchRecord = {
      id,
      category: parsed.data.category,
      title: parsed.data.title,
      message: parsed.data.message,
      targetScope: parsed.data.targetScope,
      targetAccountId,
      targetRole: parsed.data.targetRole,
      targetAccount,
      targetRecipient: {
        name: targetAccount?.name ?? (parsed.data.targetScope === 'GLOBAL' ? 'All Platform Libraries' : parsed.data.targetRole),
        email: parsed.data.testRecipient?.email || targetAccount?.email || undefined,
        phone: parsed.data.testRecipient?.phone || targetAccount?.phone || undefined,
        role: parsed.data.targetRole,
      },
      channels: parsed.data.channels,
      priority: parsed.data.priority,
      status: 'DISPATCHED',
      failureReason: null,
      retryCount: 0,
      maxRetries: 3,
      createdAt: nowIso,
      sentAt: nowIso,
      deliveredAt: null,
      lastRetryAt: null,
      idempotencyKey: id,
      read: true,
    };
    return repo.saveAsync(record, {
      actorId: actor.actorId,
      actorRole: actor.roleId,
      operation: 'COMMUNICATION.NOTIFICATION.DISPATCHED',
      oldValue: null,
      recordDeliveryLogs: true,
    });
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
    const nowIso = new Date().toISOString();
    const retried: NotificationDispatchRecord = {
      ...existing,
      status: 'DISPATCHED',
      failureReason: null,
      retryCount: (existing.retryCount ?? 0) + 1,
      lastRetryAt: nowIso,
      sentAt: existing.sentAt ?? nowIso,
    };
    return repo.saveAsync(retried, {
      actorId: actor.actorId,
      actorRole: actor.roleId,
      operation: 'COMMUNICATION.NOTIFICATION.RETRIED',
      oldValue: existing,
      recordDeliveryLogs: true,
    });
  }
}
