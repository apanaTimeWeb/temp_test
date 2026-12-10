// RESPONSIBILITY: Application service for webhook-deliveries-retries (webhook deliveries retries): orchestrates SuperadminWebhookDeliveriesRetriesRepository; owns no SQL (Rule 7).
// FLOW: SuperadminWebhookDeliveriesRetriesCommandController | SuperadminWebhookDeliveriesRetriesQueryController -> SuperadminWebhookDeliveriesRetriesService -> SuperadminWebhookDeliveriesRetriesRepository

import { Injectable, NotFoundException, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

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

  /**
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(items: readonly WebhookDeliveryRecord[]): void {
    this.repo.seed(items);
  }

  /**
   * @description Executes list operation.
   * @returns Promise resolving to the operation result.
   */
  async list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.webhook_deliveries.view', 'WEBHOOK_DELIVERIES.FORBIDDEN');
    const items = await this.repo.findAllAsync();
    return { total: items.length, items };
  }

  /**
   * @description Executes retry operation.
   * @returns Promise resolving to the operation result.
   */
  async retry(actor: { actorId: string; roleId: string; permissions: readonly string[] }, deliveryId: string) {
    assertSuperadminActor(actor, 'superadmin.webhook_deliveries.retry', 'WEBHOOK_DELIVERIES.FORBIDDEN');
    const existing = await this.repo.findByIdAsync(deliveryId);
    if (!existing) throw new NotFoundException(`WEBHOOK_DELIVERIES.NOT_FOUND:${deliveryId}`);
    const retried: WebhookDeliveryRecord = {
      ...existing,
      status: 'RETRYING',
      attemptCount: existing.attemptCount + 1,
      lastAttemptAt: new Date().toISOString(),
    };
    return this.repo.saveAsync(retried);
  }
}
