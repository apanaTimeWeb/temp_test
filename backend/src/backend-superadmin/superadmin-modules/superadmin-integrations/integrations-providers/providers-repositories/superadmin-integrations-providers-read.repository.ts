// RESPONSIBILITY: Fail-closed PostgreSQL repository for superadmin integration providers.
// FLOW: SuperadminIntegrationsProvidersService -> SuperadminIntegrationsProvidersReadRepository -> PostgreSQL (superadmin_integrations_providers_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminIntegrationsProvidersInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-exceptions/superadmin-integrations-providers-exceptions.js';
import type { IntegrationProviderRecord } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-types/superadmin-integrations-providers-record.types.js';

export interface ProviderFilter {
  readonly environment?: string;
  readonly enabled?: boolean;
}

@Injectable()
export class SuperadminIntegrationsProvidersReadRepository {
  private readonly providers = new Map<string, IntegrationProviderRecord>();
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminIntegrationsProvidersInternalException(
      'INTEGRATIONS.PROVIDERS.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for integration providers.',
    );
  }

  seed(records: readonly IntegrationProviderRecord[]): void {
    this.providers.clear();
    for (const record of records) {
      this.providers.set(record.providerKey, record);
    }
    this.seeded = true;
  }

  async findAllAsync(filter: ProviderFilter = {}): Promise<IntegrationProviderRecord[]> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const conditions: string[] = ['deleted_at IS NULL'];
        const params: unknown[] = [];

        if (filter.environment) {
          params.push(filter.environment);
          conditions.push(`payload->>'environment' = $${params.length}`);
        }
        if (filter.enabled !== undefined) {
          params.push(String(filter.enabled));
          conditions.push(`payload->>'enabled' = $${params.length}`);
        }

        const rows = (await ds.query(
          `SELECT payload FROM public.superadmin_integrations_providers_records
           WHERE ${conditions.join(' AND ')}
           ORDER BY provider_key ASC`,
          params,
        )) as Array<{ payload: IntegrationProviderRecord }>;
        return rows.map((r) => r.payload);
      } catch (error) {
        if (error instanceof SuperadminIntegrationsProvidersInternalException) {
          throw error;
        }
        throw new SuperadminIntegrationsProvidersInternalException(
          'INTEGRATIONS.PROVIDERS.QUERY_FAILED',
          'Failed to query integration providers from PostgreSQL.',
        );
      }
    }

    return Array.from(this.providers.values()).filter((item) => {
      if (filter.environment && item.environment !== filter.environment) return false;
      if (filter.enabled !== undefined && item.enabled !== filter.enabled) return false;
      return true;
    });
  }

  async findByKeyAsync(providerKey: string): Promise<IntegrationProviderRecord | null> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `SELECT payload FROM public.superadmin_integrations_providers_records
           WHERE deleted_at IS NULL AND provider_key = $1
           LIMIT 1`,
          [providerKey],
        )) as Array<{ payload: IntegrationProviderRecord }>;
        return rows[0]?.payload ?? null;
      } catch (error) {
        if (error instanceof SuperadminIntegrationsProvidersInternalException) {
          throw error;
        }
        throw new SuperadminIntegrationsProvidersInternalException(
          'INTEGRATIONS.PROVIDERS.QUERY_FAILED',
          'Failed to load integration provider from PostgreSQL.',
        );
      }
    }
    return this.providers.get(providerKey) ?? null;
  }

  async saveAsync(record: IntegrationProviderRecord): Promise<IntegrationProviderRecord> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        await ds.query(
          `INSERT INTO public.superadmin_integrations_providers_records (provider_key, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (provider_key) DO UPDATE SET payload = EXCLUDED.payload, deleted_at = NULL, updated_at = NOW()`,
          [record.providerKey, JSON.stringify(record)],
        );
        return record;
      } catch (error) {
        if (error instanceof SuperadminIntegrationsProvidersInternalException) {
          throw error;
        }
        throw new SuperadminIntegrationsProvidersInternalException(
          'INTEGRATIONS.PROVIDERS.SAVE_FAILED',
          'Failed to persist integration provider to PostgreSQL.',
        );
      }
    }
    this.providers.set(record.providerKey, record);
    return record;
  }
}
