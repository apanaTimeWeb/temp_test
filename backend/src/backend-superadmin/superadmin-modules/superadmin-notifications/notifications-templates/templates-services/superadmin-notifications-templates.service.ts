import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { z } from 'zod';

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

@Injectable()
export class SuperadminNotificationsTemplatesService {
  private readonly templates = new Map<string, NotificationTemplateRecord>();

  seed(items: readonly NotificationTemplateRecord[]): void {
    this.templates.clear();
    for (const item of items) this.templates.set(item.id, item);
  }

  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.notifications.templates.view')) {
      throw new ForbiddenException('NOTIFICATIONS.TEMPLATES.FORBIDDEN');
    }
    return { total: this.templates.size, items: Array.from(this.templates.values()) };
  }

  upsert(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.notifications.templates.update')) {
      throw new ForbiddenException('NOTIFICATIONS.TEMPLATES.FORBIDDEN');
    }
    const parsed = SuperadminNotificationTemplateUpdateSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const record: NotificationTemplateRecord = { ...parsed.data, updatedAt: new Date().toISOString() };
    this.templates.set(record.id, record);
    return record;
  }
}
