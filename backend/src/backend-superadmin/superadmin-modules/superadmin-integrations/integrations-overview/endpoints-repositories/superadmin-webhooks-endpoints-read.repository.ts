// RESPONSIBILITY: Fail-closed PostgreSQL repository for superadmin webhook endpoints.
// FLOW: SuperadminWebhooksEndpointsService -> SuperadminWebhooksEndpointsReadRepository -> PostgreSQL (superadmin_webhooks_endpoints_records)

import { BadRequestException, ConflictException, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminWebhooksEndpointsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-exceptions/superadmin-webhooks-endpoints-exceptions.js';
import type { WebhookEndpointRecord } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-types/superadmin-webhooks-endpoints-record.types.js';
import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';
import {
  appendIntegrationsAuditAndOutbox,
  extractPgCode,
  runInIntegrationsTransaction,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/integrations-overview-audit.helper.js';

const WEBHOOK_ENDPOINT_SELECT_COLUMNS =
  'id, library_id, url, description, secret_masked, events, enabled, last_delivered_at, success_rate, created_at';

interface WebhookEndpointRow {
  readonly id: string;
  readonly library_id: string;
  readonly url: string;
  readonly description: string | null;
  readonly secret_masked: string | null;
  readonly events: readonly string[] | string;
  readonly enabled: boolean;
  readonly last_delivered_at: string | null;
  readonly success_rate: string | null;
  readonly created_at: Date | string;
}

function mapWebhookEndpointRow(row: WebhookEndpointRow): WebhookEndpointRecord {
  const events =
    typeof row.events === 'string'
      ? (JSON.parse(row.events) as readonly string[])
      : Array.isArray(row.events)
        ? row.events
        : [];
  return {
    id: row.id,
    libraryId: row.library_id,
    url: row.url,
    ...(row.description != null ? { description: row.description } : {}),
    ...(row.secret_masked != null ? { secretMasked: row.secret_masked } : {}),
    events,
    enabled: Boolean(row.enabled),
    ...(row.last_delivered_at != null ? { lastDeliveredAt: row.last_delivered_at } : {}),
    ...(row.success_rate != null ? { successRate: row.success_rate } : {}),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

@Injectable()
export class SuperadminWebhooksEndpointsReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertDataSource(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminWebhooksEndpointsInternalException('WEBHOOKS.ENDPOINTS.DATASOURCE_UNAVAILABLE');
    }
    return this.dataSource;
  }

  private handleError(error: unknown): never {
    if (error instanceof SuperadminWebhooksEndpointsInternalException || error instanceof ConflictException || error instanceof BadRequestException) throw error;
    const pgCode = extractPgCode(error);
    if (pgCode === '23505') throw new ConflictException({ errorCode: 'WEBHOOKS.ENDPOINTS.DUPLICATE_KEY', message: 'Duplicate webhook endpoint conflict.' });
    if (pgCode === '22P02') throw new BadRequestException({ errorCode: 'WEBHOOKS.ENDPOINTS.INVALID_INPUT_SYNTAX', message: 'Invalid input syntax.' });
    throw new SuperadminWebhooksEndpointsInternalException('WEBHOOKS.ENDPOINTS.QUERY_FAILED');
  }

  /**
   * @description Lists active webhook endpoint records from PostgreSQL.
   */
  async findAllAsync(): Promise<WebhookEndpointRecord[]> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT ${WEBHOOK_ENDPOINT_SELECT_COLUMNS} FROM public.superadmin_webhooks_endpoints_records WHERE deleted_at IS NULL ORDER BY updated_at DESC, id DESC LIMIT 200`,
      )) as WebhookEndpointRow[];
      return rows.map((r) => mapWebhookEndpointRow(r));
    } catch (error) {
      this.handleError(error);
    }
  }

  /**
   * @description Finds an active webhook endpoint by ID from PostgreSQL.
   */
  async findByIdAsync(id: string): Promise<WebhookEndpointRecord | undefined> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT ${WEBHOOK_ENDPOINT_SELECT_COLUMNS} FROM public.superadmin_webhooks_endpoints_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
      )) as WebhookEndpointRow[];
      return rows[0] ? mapWebhookEndpointRow(rows[0]) : undefined;
    } catch (error) {
      this.handleError(error);
    }
  }

  /**
   * @description Soft-deletes a webhook endpoint by ID in PostgreSQL with transactional audit + outbox.
   */
  async softDeleteAsync(id: string, actor?: { actorId?: string; roleId?: string }): Promise<boolean> {
    const ds = this.assertDataSource();
    try {
      return await runInIntegrationsTransaction(ds, async (exec) => {
        const updatedRows = extractReturningRows<{ id: string }>(await exec(
          `UPDATE public.superadmin_webhooks_endpoints_records SET deleted_at = NOW(), updated_at = NOW() WHERE id = $1 AND deleted_at IS NULL RETURNING id`,
          [id],
        ));
        const deleted = updatedRows.length > 0;
        if (deleted) {
          await appendIntegrationsAuditAndOutbox(exec, {
            actorId: actor?.actorId,
            actorRole: actor?.roleId,
            operation: 'WEBHOOK_ENDPOINT_DELETE',
            eventType: 'WEBHOOK.ENDPOINT.DELETED',
            resourceType: 'webhook_endpoint',
            resourceId: id,
            newValue: { id, deleted: true },
          });
        }
        return deleted;
      });
    } catch (error) {
      this.handleError(error);
    }
  }

  /** Reads the encrypted HMAC signing secret internally for outbound webhook signing (never exposed in API DTOs). */
  async findEncryptedSecretByIdAsync(id: string): Promise<string | null> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT secret_encrypted FROM public.superadmin_webhooks_endpoints_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
      )) as Array<{ secret_encrypted?: string | null }>;
      return typeof rows[0]?.secret_encrypted === 'string' && rows[0].secret_encrypted.trim().length > 0
        ? rows[0].secret_encrypted
        : null;
    } catch {
      return null;
    }
  }

  /**
   * @description Upserts a webhook endpoint record in PostgreSQL with transactional audit + outbox.
   */
  async saveAsync(
    record: WebhookEndpointRecord,
    actor?: { actorId?: string; roleId?: string },
    secretEncrypted?: string | null,
  ): Promise<WebhookEndpointRecord> {
    const ds = this.assertDataSource();
    try {
      return await runInIntegrationsTransaction(ds, async (exec) => {
        const rows = extractReturningRows<WebhookEndpointRow>(await exec(
          `INSERT INTO public.superadmin_webhooks_endpoints_records (
             id, library_id, url, description, secret_masked, events, enabled,
             last_delivered_at, success_rate, created_at, secret_encrypted, updated_at, deleted_at
           )
           VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10::timestamptz, $11, NOW(), NULL)
           ON CONFLICT (id) DO UPDATE SET
             library_id = EXCLUDED.library_id,
             url = EXCLUDED.url,
             description = EXCLUDED.description,
             secret_masked = EXCLUDED.secret_masked,
             events = EXCLUDED.events,
             enabled = EXCLUDED.enabled,
             last_delivered_at = EXCLUDED.last_delivered_at,
             success_rate = EXCLUDED.success_rate,
             secret_encrypted = COALESCE(EXCLUDED.secret_encrypted, public.superadmin_webhooks_endpoints_records.secret_encrypted),
             updated_at = NOW()
           WHERE public.superadmin_webhooks_endpoints_records.deleted_at IS NULL
           RETURNING ${WEBHOOK_ENDPOINT_SELECT_COLUMNS}`,
          [record.id, record.libraryId, record.url, record.description ?? null, record.secretMasked ?? null, JSON.stringify(record.events ?? []), Boolean(record.enabled), record.lastDeliveredAt ?? null, record.successRate ?? null, record.createdAt, secretEncrypted ?? null],
        ));
        if (!rows[0]) throw new ConflictException({ errorCode: 'WEBHOOKS.ENDPOINTS.CONFLICT_DELETED', message: 'Webhook endpoint record is soft-deleted and cannot be updated.' });
        await appendIntegrationsAuditAndOutbox(exec, {
          actorId: actor?.actorId, actorRole: actor?.roleId, operation: 'WEBHOOK_ENDPOINT_SAVE', eventType: 'WEBHOOK.ENDPOINT.SAVED',
          resourceType: 'webhook_endpoint', resourceId: record.id,
          newValue: { id: record.id, libraryId: record.libraryId, url: record.url, enabled: record.enabled },
        });
        return mapWebhookEndpointRow(rows[0]);
      });
    } catch (error) { this.handleError(error); }
  }
}
