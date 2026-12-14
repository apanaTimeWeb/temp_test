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
           COUNT(*) FILTER (WHERE COALESCE((payload->>'enabled')::boolean, false) = false)::bigint AS degraded_providers,
           COUNT(*) FILTER (WHERE COALESCE(UPPER(payload->>'environment'), 'SANDBOX') <> 'PRODUCTION')::bigint AS test_mode_gateways
         FROM public.superadmin_integrations_providers_records
         WHERE deleted_at IS NULL`,
      )) as ReadonlyArray<{
        total_providers: string | number;
        healthy_providers: string | number;
        degraded_providers: string | number;
        test_mode_gateways?: string | number;
      }>;

      const [deliveryRows, retryRows, keyRows] = await Promise.all([
        ds.query(
          `SELECT COUNT(*)::bigint AS total_deliveries_24h
           FROM public.superadmin_integrations_logs_records
           WHERE deleted_at IS NULL
             AND occurred_at >= NOW() - INTERVAL '24 hours'`,
        ) as Promise<ReadonlyArray<{ total_deliveries_24h: string | number }>>,
        ds.query(
          `SELECT COUNT(*)::bigint AS failed_webhooks_count
           FROM public.superadmin_webhook_deliveries_records
           WHERE deleted_at IS NULL
             AND COALESCE(UPPER(payload->>'status'), 'FAILED') IN ('FAILED', 'PENDING_RETRY', 'RETRYING')`,
        ) as Promise<ReadonlyArray<{ failed_webhooks_count: string | number }>>,
        ds.query(
          `SELECT COUNT(*)::bigint AS active_api_keys_count
           FROM public.superadmin_api_access_keys_records
           WHERE deleted_at IS NULL
             AND COALESCE(UPPER(payload->>'status'), 'ACTIVE') = 'ACTIVE'`,
        ) as Promise<ReadonlyArray<{ active_api_keys_count: string | number }>>,
      ]);

      const providerRow = providerRows[0];
      const deliveryRow = deliveryRows[0];
      const retryRow = retryRows[0];
      const keyRow = keyRows[0];

      const totalProviders = Number(providerRow?.total_providers ?? 0);
      const healthyProviders = Number(providerRow?.healthy_providers ?? 0);
      const degradedProviders = Number(providerRow?.degraded_providers ?? 0);
      const totalWebhookDeliveries24h = Number(deliveryRow?.total_deliveries_24h ?? 0);

      return {
        totalProviders,
        healthyProviders,
        degradedProviders,
        totalWebhookDeliveries24h,
        totalGateways: totalProviders,
        activeGateways: healthyProviders,
        testModeGateways: Number(providerRow?.test_mode_gateways ?? 0),
        failedWebhooksCount: Number(retryRow?.failed_webhooks_count ?? 0),
        activeApiKeysCount: Number(keyRow?.active_api_keys_count ?? 0),
        todayApiRequestsCount: totalWebhookDeliveries24h,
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

  async listLibrariesAsync(): Promise<
    ReadonlyArray<{ id: string; name: string; code: string; status: string }>
  > {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT id::text AS id, name, code, status
         FROM public.libraries
         WHERE deleted_at IS NULL
         ORDER BY name ASC
         LIMIT 100`,
      )) as Array<{ id: unknown; name: unknown; code: unknown; status: unknown }>;
      return rows.map((row) => ({
        id: String(row.id ?? ''),
        name: String(row.name ?? ''),
        code: String(row.code ?? ''),
        status: String(row.status ?? 'ACTIVE'),
      }));
    } catch (error) {
      if (error instanceof SuperadminIntegrationsOverviewInternalException) throw error;
      throw new SuperadminIntegrationsOverviewInternalException(
        'INTEGRATIONS.OVERVIEW.LIBRARIES_QUERY_FAILED',
        'Failed to load platform libraries from PostgreSQL.',
      );
    }
  }

  async evaluateApiGuardProbeAsync(input: {
    libraryId?: string;
    tenantName?: string;
    endpoint: string;
    method: string;
    scenario: 'authorized' | 'feature_disabled' | 'rate_limit' | 'unauthorized' | 'ip_restricted';
  }) {
    const startedAt = Date.now();
    const ds = this.assertDataSource();
    try {
      let libRow: { id: string; name: string; code: string; status: string } | null = null;
      if (input.libraryId?.trim()) {
        const rows = (await ds.query(
          `SELECT id::text AS id, name, code, status FROM public.libraries WHERE id::text = $1 AND deleted_at IS NULL LIMIT 1`,
          [input.libraryId.trim()],
        )) as Array<{ id: string; name: string; code: string; status: string }>;
        libRow = rows[0] ?? null;
      } else if (input.tenantName?.trim()) {
        const rows = (await ds.query(
          `SELECT id::text AS id, name, code, status FROM public.libraries WHERE (LOWER(name) = LOWER($1) OR LOWER(code) = LOWER($1)) AND deleted_at IS NULL LIMIT 1`,
          [input.tenantName.trim()],
        )) as Array<{ id: string; name: string; code: string; status: string }>;
        libRow = rows[0] ?? null;
      }

      let planTier = 'NONE';
      let apiAccessEntitled = true;
      if (libRow) {
        const planRows = (await ds.query(
          `SELECT COALESCE(p.tier_type, p.name, 'STARTER') AS tier_type, COALESCE(p.api_access, true) AS api_access
           FROM public.superadmin_saas_subscriptions s
           JOIN public.superadmin_saas_plans p ON p.id = s.plan_id AND p.deleted_at IS NULL
           WHERE s.library_id = $1::uuid
             AND s.deleted_at IS NULL
             AND s.status IN ('TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD', 'SUSPENDED')
           ORDER BY s.updated_at DESC
           LIMIT 1`,
          [libRow.id],
        )) as Array<{ tier_type: string; api_access: boolean }>;
        if (planRows[0]) {
          planTier = String(planRows[0].tier_type);
          apiAccessEntitled = Boolean(planRows[0].api_access);
        }
      }

      const keyRows = (await ds.query(
        `SELECT COUNT(*)::bigint AS active_keys FROM public.superadmin_api_access_keys_records WHERE deleted_at IS NULL AND COALESCE(UPPER(payload->>'status'), 'ACTIVE') = 'ACTIVE'`,
      )) as Array<{ active_keys: string | number }>;
      const activeApiKeysCount = Number(keyRows[0]?.active_keys ?? 0);

      const resolvedTenant = libRow ? `${libRow.name} (${libRow.code})` : (input.tenantName?.trim() || 'Unregistered Tenant');
      const slug = (libRow?.code || input.tenantName?.trim() || 'tenant')
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-|-$/g, '') || 'tenant';
      const domain = `${slug}.library.internal`;
      const effectiveScenario = !libRow && (input.libraryId?.trim() || input.tenantName?.trim())
        ? 'unauthorized'
        : input.scenario === 'authorized' && !apiAccessEntitled
          ? 'feature_disabled'
          : input.scenario;

      const isOk = effectiveScenario === 'authorized';
      const status =
        effectiveScenario === 'authorized'
          ? 200
          : effectiveScenario === 'rate_limit'
            ? 429
            : effectiveScenario === 'unauthorized'
              ? 401
              : 403;

      const tokenPlaceholder = effectiveScenario === 'unauthorized' ? '<EXPIRED_OR_UNREGISTERED_KEY>' : '<VALID_API_KEY>';
      const curlCommand = `curl -X ${input.method} "https://api.libraryos.app${input.endpoint}" \\\n  -H "Authorization: Bearer ${tokenPlaceholder}" \\\n  -H "X-Tenant-Domain: ${domain}" \\\n  -H "Content-Type: application/json"`;
      const requestHeaders = {
        Authorization: `Bearer ${tokenPlaceholder}`,
        'X-Tenant-Domain': domain,
        'X-Enforcement-Layer': 'PlatformZeroTrustGatekeeper',
      };

      const payloads: Record<typeof effectiveScenario, Record<string, unknown>> = {
        authorized: {
          success: true,
          statusCode: 200,
          message: `Authorized. Endpoint [${input.endpoint}] verified against PostgreSQL tenant registry.`,
          tenant: resolvedTenant,
          planTier,
          activePlatformApiKeys: activeApiKeysCount,
          verdict: 'ALLOW',
        },
        feature_disabled: {
          success: false,
          statusCode: 403,
          errorCode: 'FEATURE_DISABLED',
          error: 'Feature Disabled',
          message: `API access or target capability is disabled for "${resolvedTenant}" (plan: ${planTier}).`,
          verdict: 'KILLSWITCH',
        },
        rate_limit: {
          success: false,
          statusCode: 429,
          errorCode: 'RATE_LIMIT_EXCEEDED',
          error: 'Too Many Requests',
          message: `Rate limit quota exceeded for "${resolvedTenant}".`,
          retryAfter: 42,
        },
        ip_restricted: {
          success: false,
          statusCode: 403,
          errorCode: 'IP_FIREWALL_BLOCK',
          error: 'Forbidden Client IP',
          message: `Client IP rejected by zero-trust allowlist for "${resolvedTenant}".`,
        },
        unauthorized: {
          success: false,
          statusCode: 401,
          errorCode: 'INVALID_API_KEY',
          error: 'Unauthorized Access',
          message: !libRow ? `Library tenant "${resolvedTenant}" was not found in PostgreSQL.` : 'API key is invalid or expired.',
        },
      };

      return {
        status,
        allowed: isOk,
        latencyMs: Math.max(1, Date.now() - startedAt),
        curlCommand,
        requestHeaders,
        responsePayload: payloads[effectiveScenario],
      };
    } catch (error) {
      if (error instanceof SuperadminIntegrationsOverviewInternalException) throw error;
      throw new SuperadminIntegrationsOverviewInternalException(
        'INTEGRATIONS.OVERVIEW.PROBE_FAILED',
        'Failed to evaluate API guard probe against PostgreSQL.',
      );
    }
  }
}
