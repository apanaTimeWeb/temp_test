// RESPONSIBILITY: Fail-closed PostgreSQL read repository for superadmin-integrations-overview.
// FLOW: SuperadminIntegrationsOverviewService -> SuperadminIntegrationsOverviewReadRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminIntegrationsOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-exceptions/superadmin-integrations-overview-exceptions.js';

export interface IntegrationsOverviewSummary {
  readonly totalProviders: number;
  readonly healthyProviders: number;
  readonly degradedProviders: number;
  readonly totalWebhookDeliveries24h: number;
  readonly generatedAt: string;
}

@Injectable()
export class SuperadminIntegrationsOverviewReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertDataSource(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new SuperadminIntegrationsOverviewInternalException(
        'INTEGRATIONS.OVERVIEW.DATASOURCE_UNAVAILABLE',
        'Authoritative PostgreSQL DataSource is not initialized for integrations overview.',
      );
    }
    return this.dataSource;
  }

  async getSummaryAsync(): Promise<IntegrationsOverviewSummary> {
    const ds = this.assertDataSource();
    try {
      const providerRows = (await ds.query(
        `SELECT
           COUNT(*)::bigint AS total_providers,
           COUNT(*) FILTER (WHERE COALESCE((payload->>'enabled')::boolean, false) = true)::bigint AS healthy_providers,
           COUNT(*) FILTER (WHERE COALESCE((payload->>'enabled')::boolean, false) = false)::bigint AS degraded_providers
         FROM public.superadmin_integrations_providers_records
         WHERE deleted_at IS NULL`,
      )) as ReadonlyArray<{
        total_providers: string | number;
        healthy_providers: string | number;
        degraded_providers: string | number;
      }>;

      const deliveryRows = (await ds.query(
        `SELECT COUNT(*)::bigint AS total_deliveries_24h
         FROM public.superadmin_integrations_logs_records
         WHERE deleted_at IS NULL
           AND occurred_at >= NOW() - INTERVAL '24 hours'`,
      )) as ReadonlyArray<{ total_deliveries_24h: string | number }>;

      const providerRow = providerRows[0];
      const deliveryRow = deliveryRows[0];

      return {
        totalProviders: Number(providerRow?.total_providers ?? 0),
        healthyProviders: Number(providerRow?.healthy_providers ?? 0),
        degradedProviders: Number(providerRow?.degraded_providers ?? 0),
        totalWebhookDeliveries24h: Number(deliveryRow?.total_deliveries_24h ?? 0),
        generatedAt: new Date().toISOString(),
      };
    } catch (error) {
      if (error instanceof SuperadminIntegrationsOverviewInternalException) {
        throw error;
      }
      throw new SuperadminIntegrationsOverviewInternalException(
        'INTEGRATIONS.OVERVIEW.QUERY_FAILED',
        'Failed to compute integrations overview summary from PostgreSQL.',
      );
    }
  }
}
