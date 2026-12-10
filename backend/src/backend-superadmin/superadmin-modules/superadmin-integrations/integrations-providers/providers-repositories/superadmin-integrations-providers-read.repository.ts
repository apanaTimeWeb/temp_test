// RESPONSIBILITY: Persists and queries superadmin integration providers in PostgreSQL.
// FLOW: SuperadminIntegrationsProvidersService -> SuperadminIntegrationsProvidersReadRepository -> PostgreSQL (superadmin_integrations_providers_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';
import type { IntegrationProviderRecord } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-types/superadmin-integrations-providers-record.types.js';

@Injectable()
export class SuperadminIntegrationsProvidersReadRepository {
  private readonly providers = new Map<string, IntegrationProviderRecord>();
  private schemaEnsured = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private async ensureTables(): Promise<boolean> {
    if (!this.dataSource?.isInitialized) return false;
    if (this.schemaEnsured) return true;
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_integrations_providers_records (
        provider_key TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await this.dataSource!.query(`ALTER TABLE public.superadmin_integrations_providers_records ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ`);
    this.schemaEnsured = true;
    return true;
  }

  /**
   * @description Executes findAllAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async findAllAsync(): Promise<IntegrationProviderRecord[]> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_integrations_providers_records WHERE deleted_at IS NULL ORDER BY provider_key ASC`,
      )) as Array<{ payload: IntegrationProviderRecord }>;
      if (rows.length > 0) return rows.map((r) => r.payload);
    }
    return Array.from(this.providers.values());
  }

  /**
   * @description Executes saveAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async saveAsync(record: IntegrationProviderRecord): Promise<IntegrationProviderRecord> {
    this.providers.set(record.providerKey, record);
    if (await this.ensureTables()) {
      await this.dataSource!.query(
        `INSERT INTO public.superadmin_integrations_providers_records (provider_key, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (provider_key) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [record.providerKey, JSON.stringify(record)],
      );
    }
    return record;
  }
}
