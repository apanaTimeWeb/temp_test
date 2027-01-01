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
import {
  getPortalCatalog,
  isBillingRecoveryModuleId,
} from '@/core/feature-governance/core-feature-entitlement.catalog.js';
import {
  normalizePlanTier,
  normalizeSubscriptionStatus,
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
  FeatureSubscriptionStatus,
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
  readonly custom_plan_allowed?: boolean | null;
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

interface TenantSubscriptionDbRow {
  readonly library_status?: string | null;
  readonly subscription_status?: string | null;
  readonly is_expired?: boolean | null;
  readonly is_future?: boolean | null;
  readonly plan_tier?: string | null;
}

interface TenantSubscriptionInfo {
  readonly planTier: FeaturePlanTier;
  readonly subscriptionStatus: FeatureSubscriptionStatus;
  readonly subscriptionExpired: boolean;
  readonly librarySuspended: boolean;
}

const CACHE_TTL_SECONDS = 60;
const GLOBAL_STATES_CACHE_KEY = 'features:states:all';
/** Canonical cache prefix covering all cached tenant portal entitlement snapshots. */
export const ALL_TENANT_ENTITLEMENTS_CACHE_PREFIX = 'features:snap:';

/** Canonical cache prefix for a tenant's cached portal entitlement snapshots. */
export function tenantEntitlementCachePrefix(libraryId: string): string {
  return `${ALL_TENANT_ENTITLEMENTS_CACHE_PREFIX}${libraryId.trim().toLowerCase()}:`;
}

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
    const allowed = isBillingRecoveryModuleId(entry.moduleId);
    decisions[entry.moduleId] = Object.freeze({
      moduleId: entry.moduleId,
      key: entry.key,
      portal: entry.portal,
      parentModuleId: entry.parentModuleId,
      isCore: entry.isCore,
      allowed,
      visibility: allowed ? 'VISIBLE' : 'HIDDEN',
      reason: allowed ? 'BILLING_RECOVERY_ONLY' : 'GLOBAL_KILLSWITCH_OFF',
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
    subscriptionStatus: 'UNKNOWN',
    subscriptionExpired: false,
    librarySuspended: false,
    isBillingRecoveryOnly: true,
    isGracePeriod: false,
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
              starter_plan_allowed, professional_plan_allowed, enterprise_plan_allowed, custom_plan_allowed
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
      customPlanAllowed: Boolean(r.custom_plan_allowed ?? false),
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

  private async loadTenantSubscription(ds: DataSource, libraryId: string): Promise<TenantSubscriptionInfo> {
    const rows = (await ds.query(
      `SELECT l.status AS library_status,
              sub.status AS subscription_status,
              (sub.expires_at IS NOT NULL AND sub.expires_at <= NOW()) AS is_expired,
              (sub.starts_at IS NOT NULL AND sub.starts_at > NOW()) AS is_future,
              COALESCE(p.tier_type, p.name, 'Starter') AS plan_tier
       FROM public.libraries l
       LEFT JOIN LATERAL (
         SELECT s.plan_id, s.status, s.starts_at, s.expires_at
         FROM public.superadmin_saas_subscriptions s
         WHERE s.library_id = l.id AND s.deleted_at IS NULL
           AND s.status IN ('DRAFT', 'TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD', 'SUSPENDED', 'CANCELLED', 'EXPIRED')
         ORDER BY
           CASE WHEN s.status IN ('TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD', 'SUSPENDED') THEN 0 ELSE 1 END ASC,
           s.updated_at DESC,
           s.id DESC
         LIMIT 1
       ) sub ON TRUE
       LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL
       WHERE l.id = $1::uuid AND l.deleted_at IS NULL
       LIMIT 1`,
      [libraryId],
    )) as TenantSubscriptionDbRow[];
    const row = rows[0];
    if (!row) {
      return {
        planTier: 'Starter',
        subscriptionStatus: 'NONE',
        subscriptionExpired: false,
        librarySuspended: false,
      };
    }
    const libStatus = String(row.library_status ?? '').trim().toUpperCase();
    const librarySuspended = libStatus !== '' && libStatus !== 'ACTIVE' && libStatus !== 'TRIAL';
    const subscriptionStatus = normalizeSubscriptionStatus(row.subscription_status);
    const subscriptionExpired = Boolean(row.is_expired);
    const isFuture = Boolean(row.is_future);
    const planTier = isFuture ? 'Starter' : normalizePlanTier(row.plan_tier);
    return { planTier, subscriptionStatus, subscriptionExpired, librarySuspended };
  }

  async getPortalSnapshot(query: FeatureSnapshotQuery): Promise<PortalEntitlementSnapshot> {
    const cacheKey = this.snapshotCacheKey(query);
    const cached = await this.cache.getJson<PortalEntitlementSnapshot>(cacheKey);
    if (cached && cached.decisions && Array.isArray(cached.enabledKeys)) return cached;

    if (!this.dataSource?.isInitialized) {
      return buildUnavailableSnapshot(query);
    }
    const [moduleStates, overrides, sub] = await Promise.all([
      this.loadModuleStates(this.dataSource),
      this.loadTenantOverrides(this.dataSource, query.libraryId),
      this.loadTenantSubscription(this.dataSource, query.libraryId),
    ]);
    const snapshot = resolvePortalEntitlements({
      libraryId: query.libraryId,
      branchId: query.branchId ?? null,
      portal: query.portal,
      planTier: sub.planTier,
      subscriptionStatus: sub.subscriptionStatus,
      subscriptionExpired: sub.subscriptionExpired,
      librarySuspended: sub.librarySuspended,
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
      subscriptionStatus: snapshot.subscriptionStatus,
      subscriptionExpired: snapshot.subscriptionExpired,
      librarySuspended: snapshot.librarySuspended,
      branchId: input.branchId ?? null,
      moduleStates: new Map(),
      overrides: [],
    });
  }

  async invalidateTenant(libraryId: string): Promise<void> {
    if (!libraryId) return;
    await this.cache.delByPrefix(tenantEntitlementCachePrefix(libraryId));
  }

  async invalidateAll(): Promise<void> {
    await Promise.all([
      this.cache.del(GLOBAL_STATES_CACHE_KEY),
      this.cache.delByPrefix('features:snap:'),
    ]);
  }
}
