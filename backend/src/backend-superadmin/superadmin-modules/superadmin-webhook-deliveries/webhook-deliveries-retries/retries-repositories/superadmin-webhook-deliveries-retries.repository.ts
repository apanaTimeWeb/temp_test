// FLOW: Service -> Repository -> Database
import { Injectable } from '@nestjs/common';

export interface WebhookDeliveryEntityRecord {
  readonly id: string;
  readonly endpointId: string;
  readonly eventType: string;
  readonly status: 'DELIVERED' | 'FAILED' | 'RETRYING';
  readonly attemptCount: number;
  readonly lastAttemptAt: string;
}

/**
 * superadmin-webhook-deliveries-retries.repository implementation.
 */
@Injectable()
export class SuperadminWebhookDeliveriesRetriesRepository {
  private readonly deliveries = new Map<string, WebhookDeliveryEntityRecord>();

  seed(items: readonly WebhookDeliveryEntityRecord[]): void {
    this.deliveries.clear();
    for (const d of items) this.deliveries.set(d.id, d);
  }

  findAll(): WebhookDeliveryEntityRecord[] {
    return Array.from(this.deliveries.values());
  }

  findById(deliveryId: string): WebhookDeliveryEntityRecord | undefined {
    return this.deliveries.get(deliveryId);
  }

  save(record: WebhookDeliveryEntityRecord): WebhookDeliveryEntityRecord {
    this.deliveries.set(record.id, record);
    return record;
  }
}
