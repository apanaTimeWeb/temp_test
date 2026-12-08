// FLOW: Controller -> Service -> Repository
import { ForbiddenException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { SuperadminWebhookDeliveriesRetriesRepository } from '@/backend-superadmin/superadmin-modules/superadmin-webhook-deliveries/webhook-deliveries-retries/retries-repositories/superadmin-webhook-deliveries-retries.repository.js';

export interface WebhookDeliveryRecord {
  readonly id: string;
  readonly endpointId: string;
  readonly eventType: string;
  readonly status: 'DELIVERED' | 'FAILED' | 'RETRYING';
  readonly attemptCount: number;
  readonly lastAttemptAt: string;
}

/**
 * superadmin-webhook-deliveries-retries.service implementation.
 */
@Injectable()
export class SuperadminWebhookDeliveriesRetriesService {
  private readonly repo: SuperadminWebhookDeliveriesRetriesRepository;

  constructor(@Optional() repository?: SuperadminWebhookDeliveriesRetriesRepository) {
    this.repo = repository ?? new SuperadminWebhookDeliveriesRetriesRepository();
  }

  seed(items: readonly WebhookDeliveryRecord[]): void {
    this.repo.seed(items);
  }

  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.webhook_deliveries.view')) {
      throw new ForbiddenException('WEBHOOK_DELIVERIES.FORBIDDEN');
    }
    const items = this.repo.findAll();
    return { total: items.length, items };
  }

  retry(actor: { actorId: string; roleId: string; permissions: readonly string[] }, deliveryId: string) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.webhook_deliveries.retry')) {
      throw new ForbiddenException('WEBHOOK_DELIVERIES.FORBIDDEN');
    }
    const existing = this.repo.findById(deliveryId);
    if (!existing) throw new NotFoundException(`WEBHOOK_DELIVERIES.NOT_FOUND:${deliveryId}`);
    const retried: WebhookDeliveryRecord = {
      ...existing,
      status: 'RETRYING',
      attemptCount: existing.attemptCount + 1,
      lastAttemptAt: new Date().toISOString(),
    };
    return this.repo.save(retried);
  }
}
