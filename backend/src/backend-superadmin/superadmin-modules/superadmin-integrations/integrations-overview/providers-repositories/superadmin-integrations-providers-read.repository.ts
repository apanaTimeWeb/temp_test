// RESPONSIBILITY: Fail-closed PostgreSQL repository for superadmin integration providers.
// FLOW: SuperadminIntegrationsProvidersService -> SuperadminIntegrationsProvidersReadRepository -> PostgreSQL (superadmin_integrations_providers_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import {
  appendIntegrationsAuditAndOutbox,
  runInIntegrationsTransaction,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/integrations-overview-audit.helper.js';
import { SuperadminIntegrationsProvidersInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/providers-exceptions/superadmin-integrations-providers-exceptions.js';
import type { IntegrationProviderRecord } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/providers-types/superadmin-integrations-providers-record.types.js';

export interface ProviderFilter {
  readonly environment?: string;
  readonly enabled?: boolean;
}

@Injectable()
export class SuperadminIntegrationsProvidersReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertDataSource(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new SuperadminIntegrationsProvidersInternalException(
        'INTEGRATIONS.PROVIDERS.DATASOURCE_UNAVAILABLE',
        'Authoritative PostgreSQL DataSource is not initialized for integration providers.',
      );
    }
    return this.dataSource;
  }

  async findAllAsync(filter: ProviderFilter = {}): Promise<IntegrationProviderRecord[]> {
    const ds = this.assertDataSource();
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

  async findByKeyAsync(providerKey: string): Promise<IntegrationProviderRecord | null> {
    const ds = this.assertDataSource();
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

  async saveAsync(
    record: IntegrationProviderRecord,
    actor?: { actorId?: string; roleId?: string },
  ): Promise<IntegrationProviderRecord> {
    const ds = this.assertDataSource();
    try {
      await runInIntegrationsTransaction(ds, async (exec) => {
        await exec(
          `INSERT INTO public.superadmin_integrations_providers_records (provider_key, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (provider_key) DO UPDATE SET payload = EXCLUDED.payload, deleted_at = NULL, updated_at = NOW()`,
          [record.providerKey, JSON.stringify(record)],
        );
        await appendIntegrationsAuditAndOutbox(exec, {
          actorId: actor?.actorId,
          actorRole: actor?.roleId,
          operation: 'INTEGRATION_PROVIDER_UPSERT',
          eventType: 'superadmin.integration_provider.updated',
          resourceType: 'integration_provider',
          resourceId: record.providerKey,
          newValue: {
            providerKey: record.providerKey,
            enabled: record.enabled,
            environment: record.environment,
          },
        });
      });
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
}
