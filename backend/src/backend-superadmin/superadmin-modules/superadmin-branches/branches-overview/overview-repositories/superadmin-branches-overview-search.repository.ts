// RESPONSIBILITY: Fail-closed PostgreSQL repository querying library plan, branch/seat/locker quotas, and live Admin/Manager module previews for branches-overview.
// FLOW: SuperadminBranchesOverviewLibraryLookupQueryService -> SuperadminBranchesOverviewSearchRepository -> PostgreSQL + resolvePortalEntitlements

import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import {
  normalizePlanTier,
  resolvePortalEntitlements,
} from '@/core/feature-governance/core-feature-entitlement-resolver.js';
import { getPortalCatalog } from '@/core/feature-governance/core-feature-entitlement.catalog.js';
import type {
  FeatureModuleStateEntry,
  FeaturePlanTier,
  FeaturePortalScope,
} from '@/core/feature-governance/core-feature-entitlement.types.js';

import { SuperadminBranchesOverviewException } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-exceptions/superadmin-branches-overview-exceptions.js';

import type {
  BranchLookupModulePreviewItemDto,
  SuperadminBranchesOverviewLibraryLookupItemDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-dto/superadmin-branches-overview-library-lookup-response.dto.js';

interface ModuleStateRow {
  readonly module_id: string;
  readonly portal_scope?: string | null;
  readonly parent_module_id?: string | null;
  readonly is_core?: boolean | null;
  readonly platform_default: boolean;
  readonly starter_plan_allowed: boolean;
  readonly professional_plan_allowed: boolean;
  readonly enterprise_plan_allowed: boolean;
}

function toScope(raw: string | null | undefined): FeaturePortalScope {
  const upper = String(raw ?? 'BOTH').trim().toUpperCase();
  return upper === 'ADMIN' || upper === 'MANAGER' ? upper : 'BOTH';
}

function toNullableInt(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  const n = Number(raw);
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
}

function buildPortalPreview(
  portal: 'ADMIN' | 'MANAGER',
  planTier: FeaturePlanTier,
  moduleStates: ReadonlyMap<string, FeatureModuleStateEntry>,
) {
  const snap = resolvePortalEntitlements({
    libraryId: 'branch-lookup-preview',
    portal,
    planTier,
    subscriptionStatus: 'ACTIVE',
    moduleStates,
    overrides: [],
  });
  const enabled: BranchLookupModulePreviewItemDto[] = [];
  const locked: BranchLookupModulePreviewItemDto[] = [];
  for (const entry of getPortalCatalog(portal)) {
    const decision = snap.decisions[entry.moduleId];
    if (!decision || decision.visibility === 'HIDDEN') continue;
    const item = Object.freeze({ moduleId: entry.moduleId, name: entry.name, domain: entry.domain, isCore: entry.isCore });
    if (decision.allowed) enabled.push(item);
    else locked.push(item);
  }
  return Object.freeze({ enabled: Object.freeze(enabled), locked: Object.freeze(locked) });
}

@Injectable()
export class SuperadminBranchesOverviewSearchRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new SuperadminBranchesOverviewException(
        'BRANCHES.REPOSITORY.UNAVAILABLE',
        'PostgreSQL DataSource is required for branch library lookups.',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
    return this.dataSource;
  }

  /** Lists active platform libraries with live plan, branch/seat/locker quotas, and Admin/Manager module previews. */
  async listLibraryLookup(): Promise<readonly SuperadminBranchesOverviewLibraryLookupItemDto[]> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT
           l.id::text AS id,
           l.name,
           COALESCE(p.tier_type, p.name, 'STARTER') AS plan,
           COALESCE(p.name, 'No Active Plan') AS plan_name,
           COALESCE(sub.status, 'NONE') AS subscription_status,
           p.branch_limit,
           p.seat_limit,
           p.locker_limit,
           COUNT(b.id) FILTER (WHERE b.deleted_at IS NULL AND LOWER(COALESCE(b.status, 'active')) <> 'closed')::int AS current_branch_count,
           (SELECT COUNT(*)::int FROM public.admin_seats s2 WHERE s2.library_id = l.id AND s2.deleted_at IS NULL) AS used_seats,
           (SELECT COUNT(*)::int FROM public.admin_lockers lk WHERE lk.library_id = l.id AND lk.deleted_at IS NULL) AS used_lockers
         FROM public.libraries l
         LEFT JOIN LATERAL (
           SELECT s.plan_id, s.status
           FROM public.superadmin_saas_subscriptions s
           WHERE s.library_id = l.id
             AND s.deleted_at IS NULL
             AND s.status IN ('DRAFT', 'TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD', 'SUSPENDED', 'CANCELLED', 'EXPIRED')
           ORDER BY
             CASE WHEN s.status IN ('TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD', 'SUSPENDED')
                   AND (s.starts_at IS NULL OR s.starts_at <= NOW())
                   AND (s.expires_at IS NULL OR s.expires_at > NOW()) THEN 0
                  WHEN s.status IN ('TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD', 'SUSPENDED') THEN 1
                  ELSE 2 END ASC,
             s.updated_at DESC,
             s.id DESC
           LIMIT 1
         ) sub ON TRUE
         LEFT JOIN public.superadmin_saas_plans p
           ON p.id = sub.plan_id AND p.deleted_at IS NULL
         LEFT JOIN public.branches b
           ON b.library_id = l.id
         WHERE l.deleted_at IS NULL
         GROUP BY l.id, l.name, p.tier_type, p.name, sub.status, p.branch_limit, p.seat_limit, p.locker_limit
         ORDER BY l.name ASC
         LIMIT 200`,
      )) as Array<Record<string, unknown>>;

      const stateRows = (await ds.query(
        `SELECT module_id, portal_scope, parent_module_id, is_core, platform_default,
                starter_plan_allowed, professional_plan_allowed, enterprise_plan_allowed
         FROM public.superadmin_features_overview_records
         WHERE deleted_at IS NULL`,
      )) as ModuleStateRow[];

      const moduleStates = new Map<string, FeatureModuleStateEntry>(
        (Array.isArray(stateRows) ? stateRows : []).map((r) => [
          String(r.module_id),
          {
            moduleId: String(r.module_id),
            portalScope: toScope(r.portal_scope),
            parentModuleId: r.parent_module_id ?? null,
            isCore: Boolean(r.is_core),
            platformDefault: Boolean(r.platform_default),
            starterPlanAllowed: Boolean(r.starter_plan_allowed),
            professionalPlanAllowed: Boolean(r.professional_plan_allowed),
            enterprisePlanAllowed: Boolean(r.enterprise_plan_allowed),
          },
        ]),
      );

      const previewCache = new Map<
        FeaturePlanTier,
        Pick<SuperadminBranchesOverviewLibraryLookupItemDto, 'adminModules' | 'managerModules'>
      >();
      const getPreview = (tier: FeaturePlanTier) => {
        const hit = previewCache.get(tier);
        if (hit) return hit;
        const computed = {
          adminModules: buildPortalPreview('ADMIN', tier, moduleStates),
          managerModules: buildPortalPreview('MANAGER', tier, moduleStates),
        };
        previewCache.set(tier, computed);
        return computed;
      };

      return rows.map((row) => {
        const planRaw = String(row.plan ?? 'STARTER');
        const planTier = normalizePlanTier(planRaw);
        const branchLimit = toNullableInt(row.branch_limit);
        const preview = getPreview(planTier);
        return {
          id: String(row.id ?? ''),
          name: String(row.name ?? ''),
          plan: planRaw,
          planName: String(row.plan_name ?? 'No Active Plan'),
          planTier,
          subscriptionStatus: String(row.subscription_status ?? 'NONE'),
          maxBranchesAllowed: branchLimit ?? 999_999,
          branchLimit,
          seatLimit: toNullableInt(row.seat_limit),
          lockerLimit: toNullableInt(row.locker_limit),
          currentBranchCount: Number(row.current_branch_count ?? 0),
          usedSeats: Number(row.used_seats ?? 0),
          usedLockers: Number(row.used_lockers ?? 0),
          adminModules: preview.adminModules,
          managerModules: preview.managerModules,
        };
      });
    } catch (error: unknown) {
      if (error instanceof SuperadminBranchesOverviewException) throw error;
      throw new SuperadminBranchesOverviewException(
        'BRANCHES.REPOSITORY.UNAVAILABLE',
        'Failed to query library lookup from PostgreSQL.',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
