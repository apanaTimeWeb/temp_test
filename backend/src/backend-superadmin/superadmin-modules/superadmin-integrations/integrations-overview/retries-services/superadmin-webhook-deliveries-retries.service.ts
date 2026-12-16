// RESPONSIBILITY: Application service for webhook-deliveries-retries: orchestrates SuperadminWebhookDeliveriesRetriesRepository; owns no SQL (Rule 7).
// FLOW: SuperadminWebhookDeliveriesRetriesCommandController | SuperadminWebhookDeliveriesRetriesQueryController -> SuperadminWebhookDeliveriesRetriesService -> SuperadminWebhookDeliveriesRetriesRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SuperadminWebhookDeliveriesRetriesConflictException,
  SuperadminWebhookDeliveriesRetriesInternalException,
  SuperadminWebhookDeliveriesRetriesNotFoundException,
  SuperadminWebhookDeliveriesRetriesValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/retries-exceptions/superadmin-webhook-deliveries-retries-exceptions.js';
import {
  SuperadminWebhookDeliveriesRetriesRepository,
  type WebhookDeliveryEntityRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/retries-repositories/superadmin-webhook-deliveries-retries.repository.js';

export type WebhookDeliveryRecord = WebhookDeliveryEntityRecord;

@Injectable()
export class SuperadminWebhookDeliveriesRetriesService {
  constructor(@Optional() private readonly repo?: SuperadminWebhookDeliveriesRetriesRepository) {}

  private assertRepository(): SuperadminWebhookDeliveriesRetriesRepository {
    if (!this.repo) {
      throw new SuperadminWebhookDeliveriesRetriesInternalException('WEBHOOK_DELIVERIES.REPOSITORY_UNAVAILABLE');
    }
    return this.repo;
  }

  /**
   * @description Lists webhook delivery records (optionally formatted for RAG).
   */
  async list(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    format?: string,
  ) {
    assertSuperadminActor(actor, 'superadmin.webhook_deliveries.view', 'WEBHOOK_DELIVERIES.FORBIDDEN');
    const items = await this.assertRepository().findAllAsync();
    if (format === 'rag') {
      return {
        format: 'rag' as const,
        total: items.length,
        chunks: items.map((d) => ({
          id: `webhook-delivery:${d.id}`,
          source: 'superadmin-webhook-deliveries-retries',
          text: `Delivery ${d.id} (${d.eventType}) to endpoint ${d.endpointId}: status=${d.status}, attempts=${d.attemptCount}.`,
          metadata: { endpointId: d.endpointId, status: d.status, attemptCount: d.attemptCount },
        })),
      };
    }
    return { total: items.length, items };
  }

  /**
   * @description Retries a failed/retrying webhook delivery.
   */
  async retry(actor: { actorId: string; roleId: string; permissions: readonly string[] }, deliveryId: string) {
    assertSuperadminActor(actor, 'superadmin.webhook_deliveries.retry', 'WEBHOOK_DELIVERIES.FORBIDDEN');
    if (!deliveryId || deliveryId.trim().length === 0) {
      throw new SuperadminWebhookDeliveriesRetriesValidationException('WEBHOOK_DELIVERIES.ID_REQUIRED');
    }
    const id = deliveryId.trim();
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(id);
    if (!existing) {
      throw new SuperadminWebhookDeliveriesRetriesNotFoundException(id);
    }
    if (existing.status === 'DELIVERED') {
      throw new SuperadminWebhookDeliveriesRetriesConflictException(`WEBHOOK_DELIVERIES.ALREADY_DELIVERED:${id}`);
    }
    const retried: WebhookDeliveryRecord = {
      ...existing,
      status: 'RETRYING',
      attemptCount: existing.attemptCount + 1,
      lastAttemptAt: new Date().toISOString(),
    };
    return repo.saveAsync(retried, { actorId: actor.actorId, roleId: actor.roleId });
  }
}
