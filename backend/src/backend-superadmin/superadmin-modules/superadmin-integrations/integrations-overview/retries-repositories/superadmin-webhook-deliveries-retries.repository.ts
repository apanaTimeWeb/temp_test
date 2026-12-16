// RESPONSIBILITY: Fail-closed PostgreSQL repository for webhook-deliveries-retries on superadmin_webhook_deliveries_records.
// FLOW: SuperadminWebhookDeliveriesRetriesService -> SuperadminWebhookDeliveriesRetriesRepository -> PostgreSQL (superadmin_webhook_deliveries_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import {
  appendIntegrationsAuditAndOutbox,
  runInIntegrationsTransaction,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/integrations-overview-audit.helper.js';
import { SuperadminWebhookDeliveriesRetriesInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/retries-exceptions/superadmin-webhook-deliveries-retries-exceptions.js';

export interface WebhookDeliveryEntityRecord {
  readonly id: string;
  readonly endpointId: string;
  readonly eventType: string;
  readonly status: 'DELIVERED' | 'FAILED' | 'RETRYING';
  readonly attemptCount: number;
  readonly lastAttemptAt: string;
  readonly targetUrl?: string;
  readonly statusCode?: number;
  readonly errorMessage?: string;
  readonly maxAttempts?: number;
  readonly payloadSnippet?: string;
}

@Injectable()
export class SuperadminWebhookDeliveriesRetriesRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertDataSource(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminWebhookDeliveriesRetriesInternalException('WEBHOOK_DELIVERIES.DATASOURCE_UNAVAILABLE');
    }
    return this.dataSource;
  }

  /**
   * @description Lists active webhook delivery records from PostgreSQL.
   */
  async findAllAsync(): Promise<WebhookDeliveryEntityRecord[]> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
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
   * @description Finds a webhook delivery record by ID from PostgreSQL.
   */
  async findByIdAsync(deliveryId: string): Promise<WebhookDeliveryEntityRecord | undefined> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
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
   * @description Persists a webhook delivery record to PostgreSQL with transactional audit + outbox.
   */
  async saveAsync(
    record: WebhookDeliveryEntityRecord,
    actor?: { actorId?: string; roleId?: string },
  ): Promise<WebhookDeliveryEntityRecord> {
    const ds = this.assertDataSource();
    try {
      await runInIntegrationsTransaction(ds, async (exec) => {
        await exec(
          `INSERT INTO public.superadmin_webhook_deliveries_records (id, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
          [record.id, JSON.stringify(record)],
        );
        await appendIntegrationsAuditAndOutbox(exec, {
          actorId: actor?.actorId,
          actorRole: actor?.roleId,
          operation: 'WEBHOOK_DELIVERY_RETRY',
          eventType: 'superadmin.webhook_delivery.retry_queued',
          resourceType: 'webhook_delivery',
          resourceId: record.id,
          newValue: {
            id: record.id,
            endpointId: record.endpointId,
            status: record.status,
            attemptCount: record.attemptCount,
          },
        });
      });
      return record;
    } catch (error) {
      throw new SuperadminWebhookDeliveriesRetriesInternalException(
        `WEBHOOK_DELIVERIES.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }
}
