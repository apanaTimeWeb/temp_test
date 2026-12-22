// RESPONSIBILITY: Fail-closed PostgreSQL repository querying library quota lookup data for branches-overview.
// FLOW: SuperadminBranchesOverviewLibraryLookupQueryService -> SuperadminBranchesOverviewSearchRepository -> PostgreSQL

import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { DataSource } from 'typeorm';

import { SuperadminBranchesOverviewException } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-exceptions/superadmin-branches-overview-exceptions.js';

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

  /**
   * Lists active platform libraries alongside plan branch quotas and active branch counts.
   */
  async listLibraryLookup(): Promise<readonly SuperadminBranchesOverviewLibraryLookupItemDto[]> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT
           l.id::text AS id,
           l.name,
           COALESCE(p.tier_type, p.name, 'STARTER') AS plan,
           COALESCE(p.branch_limit, 10)::int AS max_branches_allowed,
           COUNT(b.id) FILTER (WHERE b.deleted_at IS NULL AND b.status != 'closed')::int AS current_branch_count
         FROM public.libraries l
         LEFT JOIN LATERAL (
           SELECT s.plan_id
           FROM public.superadmin_saas_subscriptions s
           WHERE s.library_id = l.id
             AND s.deleted_at IS NULL
             AND s.status IN ('TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD', 'SUSPENDED')
           ORDER BY s.updated_at DESC
           LIMIT 1
         ) sub ON TRUE
         LEFT JOIN public.superadmin_saas_plans p
           ON p.id = sub.plan_id AND p.deleted_at IS NULL
         LEFT JOIN public.branches b
           ON b.library_id = l.id
         WHERE l.deleted_at IS NULL
         GROUP BY l.id, l.name, p.tier_type, p.name, p.branch_limit
         ORDER BY l.name ASC
         LIMIT 200`,
      )) as Array<Record<string, unknown>>;

      return rows.map((row) => ({
        id: String(row.id ?? ''),
        name: String(row.name ?? ''),
        plan: String(row.plan ?? 'STARTER'),
        maxBranchesAllowed: Number(row.max_branches_allowed ?? 10),
        currentBranchCount: Number(row.current_branch_count ?? 0),
      }));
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
