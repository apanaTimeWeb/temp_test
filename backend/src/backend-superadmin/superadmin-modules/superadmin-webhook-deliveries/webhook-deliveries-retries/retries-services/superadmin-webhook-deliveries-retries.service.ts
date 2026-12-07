import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';

export interface WebhookDeliveryRecord {
  readonly id: string;
  readonly endpointId: string;
  readonly eventType: string;
  readonly status: 'DELIVERED' | 'FAILED' | 'RETRYING';
  readonly attemptCount: number;
  readonly lastAttemptAt: string;
}

@Injectable()
export class SuperadminWebhookDeliveriesRetriesService {
  private readonly deliveries = new Map<string, WebhookDeliveryRecord>();

  seed(items: readonly WebhookDeliveryRecord[]): void {
    this.deliveries.clear();
    for (const d of items) this.deliveries.set(d.id, d);
  }

  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.webhook_deliveries.view')) {
      throw new ForbiddenException('WEBHOOK_DELIVERIES.FORBIDDEN');
    }
    return { total: this.deliveries.size, items: Array.from(this.deliveries.values()) };
  }

  retry(actor: { actorId: string; roleId: string; permissions: readonly string[] }, deliveryId: string) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.webhook_deliveries.retry')) {
      throw new ForbiddenException('WEBHOOK_DELIVERIES.FORBIDDEN');
    }
    const existing = this.deliveries.get(deliveryId);
    if (!existing) throw new NotFoundException(`WEBHOOK_DELIVERIES.NOT_FOUND:${deliveryId}`);
    const retried: WebhookDeliveryRecord = {
      ...existing,
      status: 'RETRYING',
      attemptCount: existing.attemptCount + 1,
      lastAttemptAt: new Date().toISOString(),
    };
    this.deliveries.set(deliveryId, retried);
    return retried;
  }
}
