// RESPONSIBILITY: Persistence layer for webhook-deliveries-retries (webhook deliveries retries): parameterized data access on superadmin_webhook_deliveries_records; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminWebhookDeliveriesRetriesService -> SuperadminWebhookDeliveriesRetriesRepository -> PostgreSQL (superadmin_webhook_deliveries_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminWebhookDeliveriesRetriesInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-webhook-deliveries/webhook-deliveries-retries/retries-exceptions/superadmin-webhook-deliveries-retries-exceptions.js';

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
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * @description Seeds in-memory records for isolated unit tests.
   */
  seed(items: readonly WebhookDeliveryEntityRecord[]): void {
    this.deliveries.clear();
    for (const d of items) this.deliveries.set(d.id, d);
    this.seeded = true;
  }

  /**
   * @description Executes findAll operation (in-memory).
   */
  findAll(): WebhookDeliveryEntityRecord[] {
    return Array.from(this.deliveries.values());
  }

  /**
   * @description Lists active webhook delivery records from PostgreSQL (or seeded test store).
   */
  async findAllAsync(): Promise<WebhookDeliveryEntityRecord[]> {
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        return Array.from(this.deliveries.values());
      }
      throw new SuperadminWebhookDeliveriesRetriesInternalException('WEBHOOK_DELIVERIES.DATASOURCE_UNAVAILABLE');
    }
    try {
      const rows = (await this.dataSource.query(
        `SELECT payload FROM public.superadmin_webhook_deliveries_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as Array<{ payload: WebhookDeliveryEntityRecord }>;
      return rows.map((r) => r.payload);
    } catch (error) {
      throw new SuperadminWebhookDeliveriesRetriesInternalException(
        `WEBHOOK_DELIVERIES.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  /**
   * @description Executes findById operation (in-memory).
   */
  findById(deliveryId: string): WebhookDeliveryEntityRecord | undefined {
    return this.deliveries.get(deliveryId);
  }

  /**
   * @description Finds a webhook delivery record by ID from PostgreSQL (or seeded test store).
   */
  async findByIdAsync(deliveryId: string): Promise<WebhookDeliveryEntityRecord | undefined> {
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        return this.deliveries.get(deliveryId);
      }
      throw new SuperadminWebhookDeliveriesRetriesInternalException('WEBHOOK_DELIVERIES.DATASOURCE_UNAVAILABLE');
    }
    try {
      const rows = (await this.dataSource.query(
        `SELECT payload FROM public.superadmin_webhook_deliveries_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [deliveryId],
      )) as Array<{ payload: WebhookDeliveryEntityRecord }>;
      return rows[0]?.payload;
    } catch (error) {
      throw new SuperadminWebhookDeliveriesRetriesInternalException(
        `WEBHOOK_DELIVERIES.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  /**
   * @description Executes save operation (in-memory).
   */
  save(record: WebhookDeliveryEntityRecord): WebhookDeliveryEntityRecord {
    this.deliveries.set(record.id, record);
    return record;
  }

  /**
   * @description Persists a webhook delivery record to PostgreSQL (or seeded test store).
   */
  async saveAsync(record: WebhookDeliveryEntityRecord): Promise<WebhookDeliveryEntityRecord> {
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        this.deliveries.set(record.id, record);
        return record;
      }
      throw new SuperadminWebhookDeliveriesRetriesInternalException('WEBHOOK_DELIVERIES.DATASOURCE_UNAVAILABLE');
    }
    try {
      await this.dataSource.query(
        `INSERT INTO public.superadmin_webhook_deliveries_records (id, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [record.id, JSON.stringify(record)],
      );
      this.deliveries.set(record.id, record);
      return record;
    } catch (error) {
      throw new SuperadminWebhookDeliveriesRetriesInternalException(
        `WEBHOOK_DELIVERIES.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }
}
