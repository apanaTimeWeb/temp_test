// FLOW: Controller -> Service -> Repository
import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';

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

export interface NotificationDispatchRecord {
  readonly id: string;
  readonly category: string;
  readonly title: string;
  readonly targetScope: string;
  readonly channels: readonly string[];
  readonly priority: string;
  readonly status: 'QUEUED' | 'DISPATCHED';
  readonly createdAt: string;
}

/**
 * superadmin-notifications-overview-dispatch.service implementation.
 */
@Injectable()
export class SuperadminNotificationsOverviewDispatchService {
  private readonly dispatches = new Map<string, NotificationDispatchRecord>();

  private assertAuth(actor: { actorId: string; roleId: string; permissions: readonly string[] }, perm: string) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes(perm)) {
      throw new ForbiddenException('NOTIFICATIONS.DISPATCH.FORBIDDEN');
    }
  }

  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    this.assertAuth(actor, 'superadmin.notifications.dispatch.view');
    return { total: this.dispatches.size, items: Array.from(this.dispatches.values()) };
  }

  dispatch(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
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
    this.dispatches.set(record.id, record);
    return record;
  }
}
