// RESPONSIBILITY: Fail-closed PostgreSQL read repository for superadmin-integrations-overview summary and libraries.
// FLOW: SuperadminIntegrationsOverviewService -> SuperadminIntegrationsOverviewReadRepository -> PostgreSQL

import { BadRequestException, ConflictException, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SuperadminIntegrationsOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-exceptions/superadmin-integrations-overview-exceptions.js';
import { extractPgCode } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/integrations-overview-audit.helper.js';
import {
  type ApiGuardProbeInput,
  SuperadminIntegrationsOverviewProbeRepository,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/superadmin-integrations-overview-probe.repository.js';

export interface IntegrationsOverviewSummary {
  readonly totalProviders: number;
  readonly healthyProviders: number;
  readonly degradedProviders: number;
  readonly totalWebhookDeliveries24h: number;
  readonly totalGateways: number;
  readonly activeGateways: number;
  readonly testModeGateways: number;
  readonly failedWebhooksCount: number;
  readonly activeApiKeysCount: number;
  readonly todayApiRequestsCount: number;
  readonly generatedAt: string;
}

@Injectable()
export class SuperadminIntegrationsOverviewReadRepository {
  private readonly probeRepo: SuperadminIntegrationsOverviewProbeRepository;

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
    @Optional() probeRepository?: SuperadminIntegrationsOverviewProbeRepository,
  ) {
    this.probeRepo = probeRepository ?? new SuperadminIntegrationsOverviewProbeRepository(dataSource);
  }

  private assertDataSource(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminIntegrationsOverviewInternalException(
        'INTEGRATIONS.OVERVIEW.DATASOURCE_UNAVAILABLE',
        'Authoritative PostgreSQL DataSource is not initialized for integrations overview.',
      );
    }
    return this.dataSource;
  }

  private rethrow(error: unknown, code: string, message: string): never {
    if (error instanceof SuperadminIntegrationsOverviewInternalException) throw error;
    const pgCode = extractPgCode(error);
    if (pgCode === '23505') throw new ConflictException({ errorCode: 'INTEGRATIONS.OVERVIEW.DUPLICATE_KEY', message: 'Duplicate record conflict.' });
    if (pgCode === '22P02') throw new BadRequestException({ errorCode: 'INTEGRATIONS.OVERVIEW.INVALID_INPUT_SYNTAX', message: 'Invalid query parameter syntax.' });
    throw new SuperadminIntegrationsOverviewInternalException(code, message);
  }

  async getSummaryAsync(): Promise<IntegrationsOverviewSummary> {
    const ds = this.assertDataSource();
    try {
      const [providerRows, deliveryRows, retryRows, keyRows] = await Promise.all([
        ds.query(
          `SELECT COUNT(*)::bigint AS total_providers,
             COUNT(*) FILTER (WHERE enabled = true)::bigint AS healthy_providers,
             COUNT(*) FILTER (WHERE enabled = false)::bigint AS degraded_providers,
             COUNT(*) FILTER (WHERE COALESCE(UPPER(environment), 'SANDBOX') <> 'PRODUCTION')::bigint AS test_mode_gateways
           FROM public.superadmin_integrations_providers_records WHERE deleted_at IS NULL`,
        ) as Promise<ReadonlyArray<{ total_providers: string | number; healthy_providers: string | number; degraded_providers: string | number; test_mode_gateways?: string | number }>>,
        ds.query(`SELECT COUNT(*)::bigint AS total_deliveries_24h FROM public.superadmin_integrations_logs_records WHERE deleted_at IS NULL AND occurred_at >= NOW() - INTERVAL '24 hours'`) as Promise<ReadonlyArray<{ total_deliveries_24h: string | number }>>,
        ds.query(`SELECT COUNT(*)::bigint AS failed_webhooks_count FROM public.superadmin_webhook_deliveries_records WHERE deleted_at IS NULL AND UPPER(status) IN ('FAILED', 'PENDING_RETRY', 'RETRYING')`) as Promise<ReadonlyArray<{ failed_webhooks_count: string | number }>>,
        ds.query(`SELECT COUNT(*)::bigint AS active_api_keys_count FROM public.superadmin_api_access_keys_records WHERE deleted_at IS NULL AND UPPER(status) = 'ACTIVE'`) as Promise<ReadonlyArray<{ active_api_keys_count: string | number }>>,
      ]);
      const p = providerRows[0];
      const totalProviders = Number(p?.total_providers ?? 0);
      const healthyProviders = Number(p?.healthy_providers ?? 0);
      const totalWebhookDeliveries24h = Number(deliveryRows[0]?.total_deliveries_24h ?? 0);
      return {
        totalProviders,
        healthyProviders,
        degradedProviders: Number(p?.degraded_providers ?? 0),
        totalWebhookDeliveries24h,
        totalGateways: totalProviders,
        activeGateways: healthyProviders,
        testModeGateways: Number(p?.test_mode_gateways ?? 0),
        failedWebhooksCount: Number(retryRows[0]?.failed_webhooks_count ?? 0),
        activeApiKeysCount: Number(keyRows[0]?.active_api_keys_count ?? 0),
        todayApiRequestsCount: totalWebhookDeliveries24h,
        generatedAt: new Date().toISOString(),
      };
    } catch (error) {
      this.rethrow(error, 'INTEGRATIONS.OVERVIEW.QUERY_FAILED', 'Failed to compute integrations overview summary from PostgreSQL.');
    }
  }

  async listLibrariesAsync(): Promise<ReadonlyArray<{ id: string; name: string; code: string; status: string }>> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT id::text AS id, name, code, status FROM public.libraries WHERE deleted_at IS NULL ORDER BY name ASC, id ASC LIMIT 100`,
      )) as Array<{ id: unknown; name: unknown; code: unknown; status: unknown }>;
      return rows.map((row) => ({ id: String(row.id ?? ''), name: String(row.name ?? ''), code: String(row.code ?? ''), status: String(row.status ?? 'ACTIVE') }));
    } catch (error) {
      this.rethrow(error, 'INTEGRATIONS.OVERVIEW.LIBRARIES_QUERY_FAILED', 'Failed to load platform libraries from PostgreSQL.');
    }
  }

  findTenantGuardFactsAsync(input: Pick<ApiGuardProbeInput, 'libraryId' | 'tenantName'>) {
    return this.probeRepo.findTenantGuardFactsAsync(input);
  }
}
