// RESPONSIBILITY: Fail-closed PostgreSQL repository for webhook-deliveries-retries on superadmin_webhook_deliveries_records.
// FLOW: SuperadminWebhookDeliveriesRetriesService -> SuperadminWebhookDeliveriesRetriesRepository -> PostgreSQL (superadmin_webhook_deliveries_records)

import { BadRequestException, ConflictException, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';
import {
  appendIntegrationsAuditAndOutbox,
  extractPgCode,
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

const DELIVERY_SELECT_COLUMNS =
  'id, endpoint_id, event_type, status, attempt_count, last_attempt_at, target_url, status_code, error_message, max_attempts, payload_snippet';

interface WebhookDeliveryRow {
  readonly id: string;
  readonly endpoint_id: string;
  readonly event_type: string;
  readonly status: WebhookDeliveryEntityRecord['status'];
  readonly attempt_count: number;
  readonly last_attempt_at: string;
  readonly target_url: string | null;
  readonly status_code: number | null;
  readonly error_message: string | null;
  readonly max_attempts: number | null;
  readonly payload_snippet: string | null;
}

function mapDeliveryRow(row: WebhookDeliveryRow): WebhookDeliveryEntityRecord {
  return {
    id: row.id,
    endpointId: row.endpoint_id,
    eventType: row.event_type,
    status: row.status,
    attemptCount: Number(row.attempt_count ?? 0),
    lastAttemptAt: row.last_attempt_at,
    ...(row.target_url != null ? { targetUrl: row.target_url } : {}),
    ...(row.status_code != null ? { statusCode: Number(row.status_code) } : {}),
    ...(row.error_message != null ? { errorMessage: row.error_message } : {}),
    ...(row.max_attempts != null ? { maxAttempts: Number(row.max_attempts) } : {}),
    ...(row.payload_snippet != null ? { payloadSnippet: row.payload_snippet } : {}),
  };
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

  private handleError(error: unknown): never {
    if (error instanceof SuperadminWebhookDeliveriesRetriesInternalException || error instanceof ConflictException || error instanceof BadRequestException) throw error;
    const pgCode = extractPgCode(error);
    if (pgCode === '23505') throw new ConflictException({ errorCode: 'WEBHOOK.DELIVERIES.DUPLICATE_KEY', message: 'Duplicate webhook delivery conflict.' });
    if (pgCode === '22P02') throw new BadRequestException({ errorCode: 'WEBHOOK.DELIVERIES.INVALID_INPUT_SYNTAX', message: 'Invalid input syntax.' });
    throw new SuperadminWebhookDeliveriesRetriesInternalException('WEBHOOK_DELIVERIES.QUERY_FAILED');
  }

  /**
   * @description Lists active webhook delivery records from PostgreSQL.
   */
  async findAllAsync(): Promise<WebhookDeliveryEntityRecord[]> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT ${DELIVERY_SELECT_COLUMNS} FROM public.superadmin_webhook_deliveries_records WHERE deleted_at IS NULL ORDER BY updated_at DESC, id DESC LIMIT 200`,
      )) as WebhookDeliveryRow[];
      return rows.map((r) => mapDeliveryRow(r));
    } catch (error) {
      this.handleError(error);
    }
  }

  /**
   * @description Finds a webhook delivery record by ID from PostgreSQL.
   */
  async findByIdAsync(deliveryId: string): Promise<WebhookDeliveryEntityRecord | undefined> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT ${DELIVERY_SELECT_COLUMNS} FROM public.superadmin_webhook_deliveries_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [deliveryId],
      )) as WebhookDeliveryRow[];
      return rows[0] ? mapDeliveryRow(rows[0]) : undefined;
    } catch (error) {
      this.handleError(error);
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
      return await runInIntegrationsTransaction(ds, async (exec) => {
        const rows = extractReturningRows<WebhookDeliveryRow>(await exec(
          `INSERT INTO public.superadmin_webhook_deliveries_records (
             id, endpoint_id, event_type, status, attempt_count, last_attempt_at,
             target_url, status_code, error_message, max_attempts, payload_snippet, updated_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())
           ON CONFLICT (id) DO UPDATE SET
             endpoint_id = EXCLUDED.endpoint_id,
             event_type = EXCLUDED.event_type,
             status = EXCLUDED.status,
             attempt_count = EXCLUDED.attempt_count,
             last_attempt_at = EXCLUDED.last_attempt_at,
             target_url = EXCLUDED.target_url,
             status_code = EXCLUDED.status_code,
             error_message = EXCLUDED.error_message,
             max_attempts = EXCLUDED.max_attempts,
             payload_snippet = EXCLUDED.payload_snippet,
             updated_at = NOW()
           WHERE public.superadmin_webhook_deliveries_records.deleted_at IS NULL
           RETURNING ${DELIVERY_SELECT_COLUMNS}`,
          [
            record.id,
            record.endpointId,
            record.eventType,
            record.status,
            Number(record.attemptCount ?? 0),
            record.lastAttemptAt,
            record.targetUrl ?? null,
            record.statusCode ?? null,
            record.errorMessage ?? null,
            record.maxAttempts ?? null,
            record.payloadSnippet ?? null,
          ],
        ));
        if (!rows[0]) {
          throw new ConflictException({
            errorCode: 'WEBHOOK_DELIVERIES.CONFLICT_DELETED',
            message: 'Webhook delivery record is soft-deleted and cannot be updated.',
          });
        }
        await appendIntegrationsAuditAndOutbox(exec, {
          actorId: actor?.actorId,
          actorRole: actor?.roleId,
          operation: 'WEBHOOK_DELIVERY_RETRY',
          eventType: 'WEBHOOK.DELIVERY.RETRY_QUEUED',
          resourceType: 'webhook_delivery',
          resourceId: record.id,
          newValue: {
            id: record.id,
            endpointId: record.endpointId,
            status: record.status,
            attemptCount: record.attemptCount,
          },
        });
        return mapDeliveryRow(rows[0]);
      });
    } catch (error) {
      this.handleError(error);
    }
  }
}
