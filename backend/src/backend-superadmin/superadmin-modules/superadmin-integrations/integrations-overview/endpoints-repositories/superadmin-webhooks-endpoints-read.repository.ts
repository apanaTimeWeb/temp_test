// RESPONSIBILITY: Persists and queries superadmin webhook endpoints in PostgreSQL.
// FLOW: SuperadminWebhooksEndpointsService -> SuperadminWebhooksEndpointsReadRepository -> PostgreSQL (superadmin_webhooks_endpoints_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminWebhooksEndpointsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-exceptions/superadmin-webhooks-endpoints-exceptions.js';
import type { WebhookEndpointRecord } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-types/superadmin-webhooks-endpoints-record.types.js';

@Injectable()
export class SuperadminWebhooksEndpointsReadRepository {
  private readonly endpoints = new Map<string, WebhookEndpointRecord>();
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * @description Seeds in-memory endpoint records for isolated unit tests.
   */
  seed(items: readonly WebhookEndpointRecord[] = []): void {
    this.endpoints.clear();
    for (const item of items) {
      this.endpoints.set(item.id, item);
    }
    this.seeded = true;
  }

  /**
   * @description Lists active webhook endpoint records from PostgreSQL (or seeded test store).
   */
  async findAllAsync(): Promise<WebhookEndpointRecord[]> {
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        return Array.from(this.endpoints.values());
      }
      throw new SuperadminWebhooksEndpointsInternalException('WEBHOOKS.ENDPOINTS.DATASOURCE_UNAVAILABLE');
    }
    try {
      const rows = (await this.dataSource.query(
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
   * @description Finds an active webhook endpoint by ID from PostgreSQL (or seeded test store).
   */
  async findByIdAsync(id: string): Promise<WebhookEndpointRecord | undefined> {
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        return this.endpoints.get(id);
      }
      throw new SuperadminWebhooksEndpointsInternalException('WEBHOOKS.ENDPOINTS.DATASOURCE_UNAVAILABLE');
    }
    try {
      const rows = (await this.dataSource.query(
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
   * @description Soft-deletes a webhook endpoint by ID in PostgreSQL (or seeded test store).
   */
  async softDeleteAsync(id: string): Promise<boolean> {
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        return this.endpoints.delete(id);
      }
      throw new SuperadminWebhooksEndpointsInternalException('WEBHOOKS.ENDPOINTS.DATASOURCE_UNAVAILABLE');
    }
    try {
      const result = (await this.dataSource.query(
        `UPDATE public.superadmin_webhooks_endpoints_records SET deleted_at = NOW(), updated_at = NOW() WHERE id = $1 AND deleted_at IS NULL RETURNING id`,
        [id],
      )) as unknown[];
      this.endpoints.delete(id);
      const updatedRows = Array.isArray(result[0]) ? (result[0] as Array<{ id: string }>) : (result as Array<{ id: string }>);
      return updatedRows.length > 0;
    } catch (error) {
      throw new SuperadminWebhooksEndpointsInternalException(
        `WEBHOOKS.ENDPOINTS.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  /**
   * @description Upserts a webhook endpoint record in PostgreSQL (or seeded test store).
   */
  async saveAsync(record: WebhookEndpointRecord): Promise<WebhookEndpointRecord> {
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        this.endpoints.set(record.id, record);
        return record;
      }
      throw new SuperadminWebhooksEndpointsInternalException('WEBHOOKS.ENDPOINTS.DATASOURCE_UNAVAILABLE');
    }
    try {
      await this.dataSource.query(
        `INSERT INTO public.superadmin_webhooks_endpoints_records (id, payload, updated_at, deleted_at)
         VALUES ($1, $2::jsonb, NOW(), NULL)
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW(), deleted_at = NULL`,
        [record.id, JSON.stringify(record)],
      );
      this.endpoints.set(record.id, record);
      return record;
    } catch (error) {
      throw new SuperadminWebhooksEndpointsInternalException(
        `WEBHOOKS.ENDPOINTS.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }
}
