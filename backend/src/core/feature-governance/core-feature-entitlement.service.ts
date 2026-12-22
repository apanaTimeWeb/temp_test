// RESPONSIBILITY: Cached PostgreSQL-backed core entitlement evaluator (60s TTL via CoreAuthCachePort, instant invalidation on SA updates).
// FLOW: Admin/Manager guards & navigation shell -> CoreFeatureEntitlementService -> PostgreSQL (superadmin_features_* + subscriptions/plans)

import { Inject, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import {
  CORE_AUTH_CACHE,
  InMemoryAuthCacheAdapter,
  type CoreAuthCachePort,
} from '@/core/authorization/services/core-auth-cache.port.js';
import { getPortalCatalog } from '@/core/feature-governance/core-feature-entitlement.catalog.js';
import {
  normalizePlanTier,
  resolveFeatureEntitlement,
  resolvePortalEntitlements,
} from '@/core/feature-governance/core-feature-entitlement-resolver.js';
import type {
  FeatureEntitlementDecision,
  FeatureModuleStateEntry,
  FeatureOverrideEntry,
  FeaturePlanTier,
  FeaturePortal,
  FeaturePortalScope,
  FeatureSnapshotQuery,
  PortalEntitlementSnapshot,
} from '@/core/feature-governance/core-feature-entitlement.types.js';

interface ModuleStateDbRow {
  readonly module_id: string;
  readonly portal_scope?: string | null;
  readonly parent_module_id?: string | null;
  readonly is_core?: boolean | null;
  readonly platform_default: boolean;
  readonly starter_plan_allowed: boolean;
  readonly professional_plan_allowed: boolean;
  readonly enterprise_plan_allowed: boolean;
}

interface OverrideDbRow {
  readonly id: string;
  readonly tenant_id: string;
  readonly branch_id: string | null;
  readonly portal_scope?: string | null;
  readonly module_id: string;
  readonly override_status: FeatureOverrideEntry['overrideStatus'];
  readonly expires_at: string | null;
  readonly updated_at: Date | string;
}

interface PlanTierDbRow {
  readonly plan_tier: string | null;
}

const CACHE_TTL_SECONDS = 60;
const GLOBAL_STATES_CACHE_KEY = 'features:states:all';

function toPortalScope(raw: string | null | undefined): FeaturePortalScope {
  const upper = (raw ?? 'BOTH').trim().toUpperCase();
  if (upper === 'ADMIN' || upper === 'MANAGER') return upper;
  return 'BOTH';
}

function buildUnavailableSnapshot(query: FeatureSnapshotQuery): PortalEntitlementSnapshot {
  const decisions: Record<string, FeatureEntitlementDecision> = {};
  const enabledKeys: string[] = [];
  const hiddenKeys: string[] = [];
  for (const entry of getPortalCatalog(query.portal)) {
    const allowed = entry.isCore;
    decisions[entry.moduleId] = Object.freeze({
      moduleId: entry.moduleId,
      key: entry.key,
      portal: entry.portal,
      parentModuleId: entry.parentModuleId,
      isCore: entry.isCore,
      allowed,
      visibility: allowed ? 'VISIBLE' : 'HIDDEN',
      reason: allowed ? 'CORE_REQUIRED' : 'GLOBAL_KILLSWITCH_OFF',
      upgradeAvailable: false,
    });
    if (allowed) enabledKeys.push(entry.moduleId);
    else hiddenKeys.push(entry.moduleId);
  }
  return Object.freeze({
    libraryId: query.libraryId,
    branchId: query.branchId ?? null,
    portal: query.portal,
    planTier: 'Starter',
    decisions: Object.freeze(decisions),
    enabledKeys: Object.freeze(enabledKeys),
    lockedKeys: Object.freeze([]),
    hiddenKeys: Object.freeze(hiddenKeys),
    resolvedAt: new Date().toISOString(),
  });
}

@Injectable()
export class CoreFeatureEntitlementService {
  private readonly cache: CoreAuthCachePort;

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
    @Optional() @Inject(CORE_AUTH_CACHE) cache?: CoreAuthCachePort,
  ) {
    this.cache = cache ?? new InMemoryAuthCacheAdapter();
  }

  private snapshotCacheKey(query: FeatureSnapshotQuery): string {
    return `features:snap:${query.libraryId.toLowerCase()}:${query.portal}:${(query.branchId ?? 'all').toLowerCase()}`;
  }

  private async loadModuleStates(ds: DataSource): Promise<Map<string, FeatureModuleStateEntry>> {
    const cached = await this.cache.getJson<FeatureModuleStateEntry[]>(GLOBAL_STATES_CACHE_KEY);
    if (cached && Array.isArray(cached)) {
      return new Map(cached.map((entry) => [entry.moduleId, entry]));
    }
    const rows = (await ds.query(
      `SELECT module_id, portal_scope, parent_module_id, is_core, platform_default,
              starter_plan_allowed, professional_plan_allowed, enterprise_plan_allowed
       FROM public.superadmin_features_overview_records
       WHERE deleted_at IS NULL`,
    )) as ModuleStateDbRow[];
    const entries: FeatureModuleStateEntry[] = rows.map((r) => ({
      moduleId: String(r.module_id),
      portalScope: toPortalScope(r.portal_scope),
      parentModuleId: r.parent_module_id ?? null,
      isCore: Boolean(r.is_core),
      platformDefault: Boolean(r.platform_default),
      starterPlanAllowed: Boolean(r.starter_plan_allowed),
      professionalPlanAllowed: Boolean(r.professional_plan_allowed),
      enterprisePlanAllowed: Boolean(r.enterprise_plan_allowed),
    }));
    await this.cache.setJson(GLOBAL_STATES_CACHE_KEY, entries, CACHE_TTL_SECONDS);
    return new Map(entries.map((entry) => [entry.moduleId, entry]));
  }

  private async loadTenantOverrides(ds: DataSource, libraryId: string): Promise<FeatureOverrideEntry[]> {
    const rows = (await ds.query(
      `SELECT id, tenant_id, branch_id, portal_scope, module_id, override_status, expires_at, updated_at
       FROM public.superadmin_features_tenant_overrides_records
       WHERE deleted_at IS NULL AND tenant_id = $1`,
      [libraryId],
    )) as OverrideDbRow[];
    return rows.map((r) => ({
      id: String(r.id),
      tenantId: String(r.tenant_id),
      branchId: r.branch_id ?? null,
      portalScope: toPortalScope(r.portal_scope),
      moduleId: String(r.module_id),
      overrideStatus: r.override_status,
      expiresAt: r.expires_at ?? null,
      updatedAt: r.updated_at instanceof Date ? r.updated_at.toISOString() : String(r.updated_at),
    }));
  }

  private async loadTenantPlanTier(ds: DataSource, libraryId: string): Promise<FeaturePlanTier> {
    const rows = (await ds.query(
      `SELECT COALESCE(p.tier_type, p.name, 'Starter') AS plan_tier
       FROM public.libraries l
       LEFT JOIN LATERAL (
         SELECT s.plan_id FROM public.superadmin_saas_subscriptions s
         WHERE s.library_id = l.id AND s.deleted_at IS NULL
           AND s.status IN ('TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD', 'SUSPENDED')
         ORDER BY s.updated_at DESC, s.id DESC LIMIT 1
       ) sub ON TRUE
       LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL
       WHERE l.id = $1::uuid AND l.deleted_at IS NULL
       LIMIT 1`,
      [libraryId],
    )) as PlanTierDbRow[];
    return normalizePlanTier(rows[0]?.plan_tier);
  }

  async getPortalSnapshot(query: FeatureSnapshotQuery): Promise<PortalEntitlementSnapshot> {
    const cacheKey = this.snapshotCacheKey(query);
    const cached = await this.cache.getJson<PortalEntitlementSnapshot>(cacheKey);
    if (cached && cached.decisions && Array.isArray(cached.enabledKeys)) return cached;

    if (!this.dataSource?.isInitialized) {
      return buildUnavailableSnapshot(query);
    }
    const [moduleStates, overrides, planTier] = await Promise.all([
      this.loadModuleStates(this.dataSource),
      this.loadTenantOverrides(this.dataSource, query.libraryId),
      this.loadTenantPlanTier(this.dataSource, query.libraryId),
    ]);
    const snapshot = resolvePortalEntitlements({
      libraryId: query.libraryId,
      branchId: query.branchId ?? null,
      portal: query.portal,
      planTier,
      moduleStates,
      overrides,
    });
    await this.cache.setJson(cacheKey, snapshot, CACHE_TTL_SECONDS);
    return snapshot;
  }

  async checkModuleAccess(input: {
    readonly libraryId: string;
    readonly portal: FeaturePortal;
    readonly moduleId: string;
    readonly branchId?: string | null;
  }): Promise<FeatureEntitlementDecision> {
    const snapshot = await this.getPortalSnapshot({
      libraryId: input.libraryId,
      portal: input.portal,
      branchId: input.branchId,
    });
    const decision = snapshot.decisions[input.moduleId];
    if (decision) return decision;
    return resolveFeatureEntitlement({
      moduleId: input.moduleId,
      portal: input.portal,
      planTier: snapshot.planTier,
      branchId: input.branchId ?? null,
      moduleStates: new Map(),
      overrides: [],
    });
  }

  async invalidateTenant(libraryId: string): Promise<void> {
    if (!libraryId) return;
    await this.cache.delByPrefix(`features:snap:${libraryId.toLowerCase()}:`);
  }

  async invalidateAll(): Promise<void> {
    await Promise.all([
      this.cache.del(GLOBAL_STATES_CACHE_KEY),
      this.cache.delByPrefix('features:snap:'),
    ]);
  }
}
