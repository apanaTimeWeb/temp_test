// RESPONSIBILITY: Owner-local parameterized search and filter queries on MASTER_DB superadmin_saas_plans (Rule 7, Rule 17, Rule 92).
// FLOW: ListQueryService -> superadmin-plans-pricing-catalog-search.repository.ts -> NumberedPage<PlanSnapshot>.

import { mapPlanSnapshot, own, type PlanSnapshot } from '../pricing-catalog-domain/superadmin-plans-pricing-catalog-snapshot.domain.ts';
import { buildPaginationMeta, parseNumberedPage } from '../../../../../core/utils/pagination.utils.ts';
import type { NumberedPage } from '../../../../../core/types/pagination.types.ts';
import type { PricingPlanFilterCriteria } from '../pricing-catalog-types/superadmin-plans-pricing-catalog-types.ts';

export interface CatalogSearchQueryRunner {
  query(sql: string, parameters?: unknown[]): Promise<unknown>;
}

const COLUMNS =
  'id::text AS id,name,currency,monthly_minor::text AS monthly_minor,yearly_minor::text AS yearly_minor,half_yearly_minor::text AS half_yearly_minor,branch_limit,member_limit,admin_limit,staff_limit,sms_credits,whatsapp_credits,storage_limit_bytes::text AS storage_limit_bytes,api_access,export_access,advanced_reports,free_trial,trial_days,backup_policy,support_level,tier_type,is_popular,active,revision';
const GUARD =
  "deleted_at IS NULL AND current_database()=$1 AND current_setting('transaction_read_only',true)='on' AND current_setting('transaction_isolation',true)='repeatable read'";

const SORT_COLUMN_MAP: Readonly<Record<string, string>> = Object.freeze({
  id: 'id',
  name: 'name',
  monthlyMinor: 'monthly_minor',
  tierType: 'tier_type',
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

/**
 * Filtered, sorted, and paginated search repository for `superadmin_saas_plans`.
 * Intent: Execute server-side filtering (`search`, `tierType`, `isPopular`, `active`) safely with allowlisted sorting.
 * Edge Cases: Rejects unallowlisted sort columns and validates exact DB read-only repeatable-read isolation.
 * Side Effects: None (read-only query).
 * AI Notes: Always preserves `deleted_at IS NULL` soft-delete boundary (Rule 29).
 */
export class SuperadminPlansPricingCatalogSearchRepository {
  constructor(private readonly masterDatabase: string) {
    if (!/^[a-z][a-z0-9_]{0,62}$/.test(masterDatabase)) {
      throw Error('PLANS.DATABASE.CONFIG_INVALID');
    }
  }

  private async verifyReadIsolation(q: CatalogSearchQueryRunner): Promise<void> {
    const rows = await q.query(
      "SELECT current_database() AS database_name,current_setting('transaction_read_only',true) AS read_only,current_setting('transaction_isolation',true) AS isolation",
    );
    if (
      !Array.isArray(rows) ||
      rows.length !== 1 ||
      own(rows[0], 'database_name') !== this.masterDatabase ||
      own(rows[0], 'read_only') !== 'on' ||
      own(rows[0], 'isolation') !== 'repeatable read'
    ) {
      throw Error('PLANS.DATABASE.IDENTITY_MISMATCH');
    }
  }

  /**
   * Executes a filtered, sorted, paginated search on `superadmin_saas_plans`.
   * @param q Verified read-only QueryRunner.
   * @param criteria Filter and pagination options.
   */
  async searchPage(
    q: CatalogSearchQueryRunner,
    criteria: Partial<PricingPlanFilterCriteria>,
  ): Promise<NumberedPage<PlanSnapshot>> {
    const f = parseNumberedPage({ page: criteria.page, limit: criteria.limit });
    await this.verifyReadIsolation(q);

    const searchPattern = criteria.search && criteria.search.trim().length > 0 ? `%${criteria.search.trim()}%` : null;
    const tierType = criteria.tierType ?? null;
    const isPopular = typeof criteria.isPopular === 'boolean' ? criteria.isPopular : null;
    const active = typeof criteria.active === 'boolean' ? criteria.active : null;

    const sortColumn = SORT_COLUMN_MAP[criteria.sortBy ?? 'id'] ?? 'id';
    const sortDir = criteria.sortOrder === 'DESC' ? 'DESC' : 'ASC';

    const whereClause = `${GUARD}
      AND ($2::text IS NULL OR name ILIKE $2)
      AND ($3::text IS NULL OR tier_type = $3)
      AND ($4::boolean IS NULL OR is_popular = $4)
      AND ($5::boolean IS NULL OR active = $5)`;
    const filterParams: unknown[] = [this.masterDatabase, searchPattern, tierType, isPopular, active];

    const countRows = await q.query(
      `SELECT count(*)::text AS total FROM public.superadmin_saas_plans WHERE ${whereClause}`,
      filterParams,
    );
    if (!Array.isArray(countRows) || countRows.length !== 1) throw Error('PLANS.ROWS.INVALID');
    const rawTotal = own(countRows[0], 'total');
    if (typeof rawTotal !== 'string' || !/^(0|[1-9][0-9]*)$/.test(rawTotal)) throw Error('PLANS.ROWS.INVALID');

    const total = Number(rawTotal);
    const meta = buildPaginationMeta(total, f.page, f.limit);
    const rows = await q.query(
      `SELECT ${COLUMNS} FROM public.superadmin_saas_plans WHERE ${whereClause} ORDER BY ${sortColumn} ${sortDir}, id ASC LIMIT $6 OFFSET $7`,
      [...filterParams, f.limit, f.offset],
    );
    if (!Array.isArray(rows)) throw Error('PLANS.ROWS.INVALID');

    const items = rows.map((row) => mapPlanSnapshot(row));
    return Object.freeze({ items: Object.freeze(items), meta });
  }
}
