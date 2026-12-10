// RESPONSIBILITY: Persists and queries superadmin webhook endpoints in PostgreSQL.
// FLOW: SuperadminWebhooksEndpointsService -> SuperadminWebhooksEndpointsReadRepository -> PostgreSQL (superadmin_webhooks_endpoints_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';
import type { WebhookEndpointRecord } from '@/backend-superadmin/superadmin-modules/superadmin-webhooks/webhooks-endpoints/endpoints-types/superadmin-webhooks-endpoints-record.types.js';

@Injectable()
export class SuperadminWebhooksEndpointsReadRepository {
  private readonly endpoints = new Map<string, WebhookEndpointRecord>();
  private schemaEnsured = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private async ensureTables(): Promise<boolean> {
    if (!this.dataSource?.isInitialized) return false;
    if (this.schemaEnsured) return true;
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_webhooks_endpoints_records (
        id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await this.dataSource!.query(`ALTER TABLE public.superadmin_webhooks_endpoints_records ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ`);
    this.schemaEnsured = true;
    return true;
  }

  /**
   * @description Executes findAllAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async findAllAsync(): Promise<WebhookEndpointRecord[]> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_webhooks_endpoints_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as Array<{ payload: WebhookEndpointRecord }>;
      return rows.map((r) => r.payload);
    }
    return Array.from(this.endpoints.values());
  }

  async softDeleteAsync(id: string): Promise<boolean> {
    const existed = this.endpoints.delete(id);
    if (await this.ensureTables()) {
      const result = (await this.dataSource!.query(
        `UPDATE public.superadmin_webhooks_endpoints_records SET deleted_at = NOW(), updated_at = NOW() WHERE id = $1 AND deleted_at IS NULL RETURNING id`,
        [id],
      )) as unknown[];
      const updatedRows = Array.isArray(result[0]) ? (result[0] as Array<{ id: string }>) : (result as Array<{ id: string }>);
      return updatedRows.length > 0;
    }
    return existed;
  }

  /**
   * @description Executes saveAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async saveAsync(record: WebhookEndpointRecord): Promise<WebhookEndpointRecord> {
    this.endpoints.set(record.id, record);
    if (await this.ensureTables()) {
      await this.dataSource!.query(
        `INSERT INTO public.superadmin_webhooks_endpoints_records (id, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [record.id, JSON.stringify(record)],
      );
    }
    return record;
  }
}
