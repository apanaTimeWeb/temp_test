// RESPONSIBILITY: Read-only PostgreSQL repository fetching tenant, plan API-access, and active API-key facts for API guard probes (no HTTP formatting).
// FLOW: SuperadminIntegrationsOverviewReadRepository -> SuperadminIntegrationsOverviewProbeRepository -> PostgreSQL

import { BadRequestException, ConflictException, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SuperadminIntegrationsOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-exceptions/superadmin-integrations-overview-exceptions.js';
import { extractPgCode } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/integrations-overview-audit.helper.js';

export interface ApiGuardProbeInput {
  libraryId?: string;
  tenantName?: string;
  endpoint: string;
  method: string;
  scenario: 'authorized' | 'feature_disabled' | 'rate_limit' | 'unauthorized' | 'ip_restricted';
}

export interface ApiGuardTenantFacts {
  readonly library: { readonly id: string; readonly name: string; readonly code: string; readonly status: string } | null;
  readonly planTier: string;
  readonly apiAccessEntitled: boolean;
  readonly activeApiKeysCount: number;
}

@Injectable()
export class SuperadminIntegrationsOverviewProbeRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertDataSource(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminIntegrationsOverviewInternalException(
        'INTEGRATIONS.OVERVIEW.DATASOURCE_UNAVAILABLE',
        'Authoritative PostgreSQL DataSource is not initialized for integrations overview.',
      );
    }
    return this.dataSource;
  }

  async findTenantGuardFactsAsync(input: Pick<ApiGuardProbeInput, 'libraryId' | 'tenantName'>): Promise<ApiGuardTenantFacts> {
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
      let apiAccessEntitled = false;
      if (libRow) {
        const planRows = (await ds.query(
          `SELECT COALESCE(p.tier_type, p.name, 'STARTER') AS tier_type, COALESCE(p.api_access, false) AS api_access
           FROM public.superadmin_saas_subscriptions s
           JOIN public.superadmin_saas_plans p ON p.id = s.plan_id AND p.deleted_at IS NULL
           WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL
             AND s.status IN ('TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD')
             AND (s.starts_at IS NULL OR s.starts_at <= NOW())
             AND (s.expires_at IS NULL OR s.expires_at > NOW())
           ORDER BY s.updated_at DESC, s.id DESC LIMIT 1`,
          [libRow.id],
        )) as Array<{ tier_type: string; api_access: boolean }>;
        if (planRows[0]) {
          planTier = String(planRows[0].tier_type);
          apiAccessEntitled = Boolean(planRows[0].api_access);
        }
      }

      const keyRows = (await ds.query(
        `SELECT COUNT(*)::bigint AS active_keys FROM public.superadmin_api_access_keys_records WHERE deleted_at IS NULL AND UPPER(status) = 'ACTIVE'`,
      )) as Array<{ active_keys: string | number }>;
      const activeApiKeysCount = Number(keyRows[0]?.active_keys ?? 0);

      return { library: libRow, planTier, apiAccessEntitled, activeApiKeysCount };
    } catch (error) {
      if (error instanceof SuperadminIntegrationsOverviewInternalException) throw error;
      const code = extractPgCode(error);
      if (code === '23505') throw new ConflictException({ errorCode: 'INTEGRATIONS.OVERVIEW.DUPLICATE_KEY', message: 'Duplicate record conflict.' });
      if (code === '22P02') throw new BadRequestException({ errorCode: 'INTEGRATIONS.OVERVIEW.INVALID_INPUT_SYNTAX', message: 'Invalid query parameter syntax.' });
      throw new SuperadminIntegrationsOverviewInternalException('INTEGRATIONS.OVERVIEW.PROBE_FAILED', 'Failed to evaluate API guard probe against PostgreSQL.');
    }
  }
}
