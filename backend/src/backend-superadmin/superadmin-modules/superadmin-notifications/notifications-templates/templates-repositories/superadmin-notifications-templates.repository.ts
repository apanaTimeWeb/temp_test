// FLOW: Service -> Repository -> Database
import { Injectable } from '@nestjs/common';

export interface NotificationTemplateEntityRecord {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly defaultPriority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  readonly updatedAt: string;
}

/**
 * superadmin-notifications-templates.repository implementation.
 */
@Injectable()
export class SuperadminNotificationsTemplatesRepository {
  private readonly templates = new Map<string, NotificationTemplateEntityRecord>();

  seed(items: readonly NotificationTemplateEntityRecord[]): void {
    this.templates.clear();
    for (const item of items) this.templates.set(item.id, item);
  }

  findAll(): NotificationTemplateEntityRecord[] {
    return Array.from(this.templates.values());
  }

  save(record: NotificationTemplateEntityRecord): NotificationTemplateEntityRecord {
    this.templates.set(record.id, record);
    return record;
  }
}
