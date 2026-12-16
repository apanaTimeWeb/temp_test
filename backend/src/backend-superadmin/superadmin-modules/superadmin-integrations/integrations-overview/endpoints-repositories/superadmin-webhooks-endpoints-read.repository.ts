// RESPONSIBILITY: Fail-closed PostgreSQL repository for superadmin webhook endpoints.
// FLOW: SuperadminWebhooksEndpointsService -> SuperadminWebhooksEndpointsReadRepository -> PostgreSQL (superadmin_webhooks_endpoints_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminWebhooksEndpointsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-exceptions/superadmin-webhooks-endpoints-exceptions.js';
import type { WebhookEndpointRecord } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-types/superadmin-webhooks-endpoints-record.types.js';
import {
  appendIntegrationsAuditAndOutbox,
  runInIntegrationsTransaction,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/integrations-overview-audit.helper.js';

@Injectable()
export class SuperadminWebhooksEndpointsReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertDataSource(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminWebhooksEndpointsInternalException('WEBHOOKS.ENDPOINTS.DATASOURCE_UNAVAILABLE');
    }
    return this.dataSource;
  }

  /**
   * @description Lists active webhook endpoint records from PostgreSQL.
   */
  async findAllAsync(): Promise<WebhookEndpointRecord[]> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT payload FROM public.superadmin_webhooks_endpoints_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as Array<{ payload: WebhookEndpointRecord }>;
      return rows.map((r) => r.payload);
    } catch (error) {
      throw new SuperadminWebhooksEndpointsInternalException(
        `WEBHOOKS.ENDPOINTS.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  /**
   * @description Finds an active webhook endpoint by ID from PostgreSQL.
   */
  async findByIdAsync(id: string): Promise<WebhookEndpointRecord | undefined> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT payload FROM public.superadmin_webhooks_endpoints_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
      )) as Array<{ payload: WebhookEndpointRecord }>;
      return rows[0]?.payload;
    } catch (error) {
      throw new SuperadminWebhooksEndpointsInternalException(
        `WEBHOOKS.ENDPOINTS.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  /**
   * @description Soft-deletes a webhook endpoint by ID in PostgreSQL with transactional audit + outbox.
   */
  async softDeleteAsync(id: string, actor?: { actorId?: string; roleId?: string }): Promise<boolean> {
    const ds = this.assertDataSource();
    try {
      return await runInIntegrationsTransaction(ds, async (exec) => {
        const result = (await exec(
          `UPDATE public.superadmin_webhooks_endpoints_records SET deleted_at = NOW(), updated_at = NOW() WHERE id = $1 AND deleted_at IS NULL RETURNING id`,
          [id],
        )) as unknown[];
        const updatedRows = Array.isArray(result[0]) ? (result[0] as Array<{ id: string }>) : (result as Array<{ id: string }>);
        const deleted = updatedRows.length > 0;
        if (deleted) {
          await appendIntegrationsAuditAndOutbox(exec, {
            actorId: actor?.actorId,
            actorRole: actor?.roleId,
            operation: 'WEBHOOK_ENDPOINT_DELETE',
            eventType: 'superadmin.webhook_endpoint.deleted',
            resourceType: 'webhook_endpoint',
            resourceId: id,
            newValue: { id, deleted: true },
          });
        }
        return deleted;
      });
    } catch (error) {
      throw new SuperadminWebhooksEndpointsInternalException(
        `WEBHOOKS.ENDPOINTS.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  /**
   * @description Upserts a webhook endpoint record in PostgreSQL with transactional audit + outbox.
   */
  async saveAsync(
    record: WebhookEndpointRecord,
    actor?: { actorId?: string; roleId?: string },
  ): Promise<WebhookEndpointRecord> {
    const ds = this.assertDataSource();
    try {
      await runInIntegrationsTransaction(ds, async (exec) => {
        await exec(
          `INSERT INTO public.superadmin_webhooks_endpoints_records (id, payload, updated_at, deleted_at)
           VALUES ($1, $2::jsonb, NOW(), NULL)
           ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW(), deleted_at = NULL`,
          [record.id, JSON.stringify(record)],
        );
        await appendIntegrationsAuditAndOutbox(exec, {
          actorId: actor?.actorId,
          actorRole: actor?.roleId,
          operation: 'WEBHOOK_ENDPOINT_SAVE',
          eventType: 'superadmin.webhook_endpoint.saved',
          resourceType: 'webhook_endpoint',
          resourceId: record.id,
          newValue: {
            id: record.id,
            libraryId: record.libraryId,
            url: record.url,
            enabled: record.enabled,
          },
        });
      });
      return record;
    } catch (error) {
      throw new SuperadminWebhooksEndpointsInternalException(
        `WEBHOOKS.ENDPOINTS.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }
}
