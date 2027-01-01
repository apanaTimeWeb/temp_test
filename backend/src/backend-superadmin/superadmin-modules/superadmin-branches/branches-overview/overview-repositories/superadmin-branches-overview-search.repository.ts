// RESPONSIBILITY: Fail-closed PostgreSQL repository querying library plan, quotas, overrides, and live Admin/Manager module previews for branches-overview.
// FLOW: SuperadminBranchesOverviewLibraryLookupQueryService -> SuperadminBranchesOverviewSearchRepository -> PostgreSQL + preview helper

import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { normalizePlanTier } from '@/core/feature-governance/core-feature-entitlement-resolver.js';

import { SuperadminBranchesOverviewException } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-exceptions/superadmin-branches-overview-exceptions.js';
import {
  buildBranchLookupPortalPreview,
  groupBranchLookupOverrides,
  mapBranchLookupModuleStates,
  toNullableInt,
  type BranchLookupModuleStateRow,
  type BranchLookupOverrideRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-preview.helper.js';

import type { SuperadminBranchesOverviewLibraryLookupItemDto } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-dto/superadmin-branches-overview-library-lookup-response.dto.js';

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

  /** Lists active platform libraries with live plan, quotas, overrides, and Admin/Manager module previews. */
  async listLibraryLookup(): Promise<readonly SuperadminBranchesOverviewLibraryLookupItemDto[]> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT
           l.id::text AS id,
           l.name,
           l.status AS library_status,
           COALESCE(p.tier_type, p.name, 'STARTER') AS plan,
           COALESCE(p.name, 'No Active Plan') AS plan_name,
           p.active AS plan_active,
           COALESCE(sub.status, 'NONE') AS subscription_status,
           COALESCE(sub.is_expired, FALSE) AS is_expired,
           p.branch_limit,
           p.seat_limit,
           p.locker_limit,
           COUNT(b.id) FILTER (WHERE b.deleted_at IS NULL AND LOWER(COALESCE(b.status, 'active')) <> 'closed')::int AS current_branch_count,
           (SELECT COUNT(*)::int FROM public.admin_seats s2 WHERE s2.library_id = l.id AND s2.deleted_at IS NULL) AS used_seats,
           (SELECT COUNT(*)::int FROM public.admin_lockers lk WHERE lk.library_id = l.id AND lk.deleted_at IS NULL) AS used_lockers
         FROM public.libraries l
         LEFT JOIN LATERAL (
           SELECT s.plan_id,
                  s.status,
                  (s.expires_at IS NOT NULL AND s.expires_at <= NOW()) AS is_expired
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
         GROUP BY l.id, l.name, l.status, p.tier_type, p.name, p.active, sub.status, sub.is_expired, p.branch_limit, p.seat_limit, p.locker_limit
         ORDER BY l.name ASC
         LIMIT 200`,
      )) as Array<Record<string, unknown>>;

      const libraryIds = rows.map((row) => String(row.id ?? '')).filter((id) => id.length > 0);
      const [stateRows, overrideRows] = await Promise.all([
        ds.query(
          `SELECT module_id, portal_scope, parent_module_id, is_core, platform_default,
                  starter_plan_allowed, professional_plan_allowed, enterprise_plan_allowed, custom_plan_allowed
           FROM public.superadmin_features_overview_records
           WHERE deleted_at IS NULL`,
        ) as Promise<BranchLookupModuleStateRow[]>,
        libraryIds.length > 0
          ? (ds.query(
              `SELECT id, tenant_id, branch_id, portal_scope, module_id, override_status, expires_at, updated_at
               FROM public.superadmin_features_tenant_overrides_records
               WHERE deleted_at IS NULL
                 AND branch_id IS NULL
                 AND tenant_id = ANY($1::text[])`,
              [libraryIds],
            ) as Promise<BranchLookupOverrideRow[]>)
          : Promise.resolve([] as BranchLookupOverrideRow[]),
      ]);

      const moduleStates = mapBranchLookupModuleStates(Array.isArray(stateRows) ? stateRows : []);
      const overridesByTenant = groupBranchLookupOverrides(Array.isArray(overrideRows) ? overrideRows : []);

      return rows.map((row) => {
        const id = String(row.id ?? '');
        const planRaw = String(row.plan ?? 'STARTER');
        const planTier = normalizePlanTier(planRaw);
        const subscriptionStatus = String(row.subscription_status ?? 'NONE');
        const subscriptionExpired = Boolean(row.is_expired);
        const librarySuspended = String(row.library_status ?? '').trim().toUpperCase() === 'SUSPENDED';
        const overrides = overridesByTenant.get(id) ?? [];
        const branchLimit = toNullableInt(row.branch_limit);
        const previewInput = { libraryId: id, planTier, subscriptionStatus, subscriptionExpired, librarySuspended, moduleStates, overrides };
        return {
          id,
          name: String(row.name ?? ''),
          plan: planRaw,
          planName: String(row.plan_name ?? 'No Active Plan'),
          planTier,
          planActive: row.plan_active === null || row.plan_active === undefined ? undefined : Boolean(row.plan_active),
          subscriptionStatus,
          maxBranchesAllowed: branchLimit ?? 999_999,
          branchLimit,
          seatLimit: toNullableInt(row.seat_limit),
          lockerLimit: toNullableInt(row.locker_limit),
          currentBranchCount: Number(row.current_branch_count ?? 0),
          usedSeats: Number(row.used_seats ?? 0),
          usedLockers: Number(row.used_lockers ?? 0),
          adminModules: buildBranchLookupPortalPreview({ ...previewInput, portal: 'ADMIN' }),
          managerModules: buildBranchLookupPortalPreview({ ...previewInput, portal: 'MANAGER' }),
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
