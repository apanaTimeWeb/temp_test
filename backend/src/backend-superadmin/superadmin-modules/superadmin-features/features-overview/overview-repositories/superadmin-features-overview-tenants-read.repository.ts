// RESPONSIBILITY: Read-only PostgreSQL query repository for listing active libraries, subscription plan tiers, and branches for feature override targeting.
// FLOW: SuperadminFeaturesOverviewSearchRepository -> SuperadminFeaturesOverviewTenantsReadRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { normalizePlanTier } from '@/core/feature-governance/core-feature-entitlement-resolver.js';

import { SuperadminFeaturesOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-exceptions/superadmin-features-overview-exceptions.js';
import { mapOverviewPgError } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-helpers.js';

export interface FeatureTargetTenant {
  id: string;
  name: string;
  code: string;
  planTier: string;
  branches: ReadonlyArray<{ id: string; name: string; code: string }>;
}

@Injectable()
export class SuperadminFeaturesOverviewTenantsReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertDataSource(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminFeaturesOverviewInternalException(
        'FEATURES.OVERVIEW.DATASOURCE_UNAVAILABLE',
        'Authoritative PostgreSQL DataSource is not initialized for features overview.',
      );
    }
    return this.dataSource;
  }

  async listTenantsAsync(): Promise<ReadonlyArray<FeatureTargetTenant>> {
    const ds = this.assertDataSource();
    try {
      const [libs, branches] = await Promise.all([
        ds.query(
          `SELECT l.id::text AS id, l.name, l.code, COALESCE(p.tier_type, p.name, 'Starter') AS plan_tier
           FROM public.libraries l
           LEFT JOIN LATERAL (
             SELECT s.plan_id, s.id FROM public.superadmin_saas_subscriptions s
             WHERE s.library_id = l.id AND s.deleted_at IS NULL
               AND s.status IN ('TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD', 'SUSPENDED')
             ORDER BY s.updated_at DESC, s.id DESC LIMIT 1
           ) sub ON TRUE
           LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL
           WHERE l.deleted_at IS NULL ORDER BY l.name ASC, l.id ASC LIMIT 200`,
        ) as Promise<Array<{ id: unknown; name: unknown; code: unknown; plan_tier: unknown }>>,
        ds.query(
          `SELECT id::text AS id, library_id::text AS library_id, name, code
           FROM public.branches WHERE deleted_at IS NULL AND status != 'closed' ORDER BY name ASC, id ASC LIMIT 1000`,
        ) as Promise<Array<{ id: unknown; library_id: unknown; name: unknown; code: unknown }>>,
      ]);

      const branchMap = new Map<string, Array<{ id: string; name: string; code: string }>>();
      for (const b of branches) {
        const lid = String(b.library_id ?? '');
        if (!lid) continue;
        const list = branchMap.get(lid) ?? [];
        list.push({ id: String(b.id ?? ''), name: String(b.name ?? ''), code: String(b.code ?? '') });
        branchMap.set(lid, list);
      }

      return libs.map((lib) => {
        const id = String(lib.id ?? '');
        return {
          id,
          name: String(lib.name ?? ''),
          code: String(lib.code ?? ''),
          planTier: normalizePlanTier(String(lib.plan_tier ?? 'Starter')),
          branches: branchMap.get(id) ?? [],
        };
      });
    } catch (error: unknown) {
      mapOverviewPgError(error, 'FEATURES.OVERVIEW.TENANTS_QUERY_FAILED', 'Failed to query platform libraries from PostgreSQL.');
    }
  }
}
