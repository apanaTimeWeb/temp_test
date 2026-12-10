// RESPONSIBILITY: Persistence layer for webhook-deliveries-retries (webhook deliveries retries): parameterized data access on superadmin_webhook_deliveries_records; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminWebhookDeliveriesRetriesService -> SuperadminWebhookDeliveriesRetriesRepository -> PostgreSQL (superadmin_webhook_deliveries_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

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
  private schemaEnsured = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private async ensureTables(): Promise<boolean> {
    if (!this.dataSource?.isInitialized) return false;
    if (this.schemaEnsured) return true;
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_webhook_deliveries_records (
        id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await this.dataSource!.query(`ALTER TABLE public.superadmin_webhook_deliveries_records ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ`);
    this.schemaEnsured = true;
    return true;
  }

  /**
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(items: readonly WebhookDeliveryEntityRecord[]): void {
    this.deliveries.clear();
    for (const d of items) this.deliveries.set(d.id, d);
  }

  /**
   * @description Executes findAll operation.
   * @returns Operation result.
   */
  findAll(): WebhookDeliveryEntityRecord[] {
    return Array.from(this.deliveries.values());
  }

  /**
   * @description Executes findAllAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async findAllAsync(): Promise<WebhookDeliveryEntityRecord[]> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_webhook_deliveries_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as Array<{ payload: WebhookDeliveryEntityRecord }>;
      if (rows.length > 0) return rows.map((r) => r.payload);
      if (this.deliveries.size > 0) {
        for (const d of this.deliveries.values()) {
          await this.dataSource!.query(
            `INSERT INTO public.superadmin_webhook_deliveries_records (id, payload, updated_at)
             VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (id) DO NOTHING`,
            [d.id, JSON.stringify(d)],
          );
        }
      }
    }
    return Array.from(this.deliveries.values());
  }

  /**
   * @description Executes findById operation.
   * @returns Operation result.
   */
  findById(deliveryId: string): WebhookDeliveryEntityRecord | undefined {
    return this.deliveries.get(deliveryId);
  }

  /**
   * @description Executes findByIdAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async findByIdAsync(deliveryId: string): Promise<WebhookDeliveryEntityRecord | undefined> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_webhook_deliveries_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [deliveryId],
      )) as Array<{ payload: WebhookDeliveryEntityRecord }>;
      if (rows[0]?.payload) return rows[0].payload;
    }
    return this.deliveries.get(deliveryId);
  }

  /**
   * @description Executes save operation.
   * @returns Operation result.
   */
  save(record: WebhookDeliveryEntityRecord): WebhookDeliveryEntityRecord {
    this.deliveries.set(record.id, record);
    return record;
  }

  /**
   * @description Executes saveAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async saveAsync(record: WebhookDeliveryEntityRecord): Promise<WebhookDeliveryEntityRecord> {
    this.deliveries.set(record.id, record);
    if (await this.ensureTables()) {
      await this.dataSource!.query(
        `INSERT INTO public.superadmin_webhook_deliveries_records (id, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [record.id, JSON.stringify(record)],
      );
    }
    return record;
  }
}
