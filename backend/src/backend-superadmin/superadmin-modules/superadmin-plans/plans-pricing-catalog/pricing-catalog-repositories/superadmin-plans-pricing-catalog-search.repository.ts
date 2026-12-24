// RESPONSIBILITY: Owner-local parameterized search and filter queries on MASTER_DB superadmin_saas_plans (Rule 7, Rule 17, Rule 92).
// FLOW: services -> SuperadminPlansPricingCatalogSearchRepository -> PostgreSQL (superadmin_saas_plans)

import { InternalServerErrorException } from '@nestjs/common';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import { mapPlanSnapshot, own, type PlanSnapshot } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-domain/superadmin-plans-pricing-catalog-snapshot.domain.js';
import { escapePlanLikePattern } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-repositories/superadmin-plans-pricing-catalog-summary.helpers.js';

import type { NumberedPage } from '@/core/types/pagination.types.js';
import type { PricingPlanFilterCriteria } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-types/superadmin-plans-pricing-catalog-types.js';

export interface CatalogSearchQueryRunner {
  query(sql: string, parameters?: unknown[]): Promise<unknown>;
}

const COLUMNS =
  'id::text AS id,name,currency,monthly_minor::text AS monthly_minor,yearly_minor::text AS yearly_minor,half_yearly_minor::text AS half_yearly_minor,branch_limit,member_limit,admin_limit,staff_limit,seat_limit,locker_limit,sms_credits,whatsapp_credits,storage_limit_bytes::text AS storage_limit_bytes,api_access,export_access,advanced_reports,free_trial,trial_days,backup_policy,support_level,tier_type,is_popular,active,revision';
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
  private readonly masterDatabase: string;

  constructor(masterDatabase: string) {
    if (!/^[a-z][a-z0-9_]{0,62}$/.test(masterDatabase)) {
      throw new InternalServerErrorException('PLANS.DATABASE.CONFIG_INVALID');
    }
    this.masterDatabase = masterDatabase;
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
      throw new InternalServerErrorException('PLANS.DATABASE.IDENTITY_MISMATCH');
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
    const error = 'VALIDATION.DTO.FAILED';
    const allowed = ['page','limit','search','tierType','isPopular','active','sortBy','sortOrder'];
    if (!criteria || typeof criteria !== 'object' || Array.isArray(criteria) || ![Object.prototype,null].includes(Object.getPrototypeOf(criteria)) || Reflect.ownKeys(criteria).some(k => typeof k !== 'string' || !allowed.includes(k))) throw new InternalServerErrorException(error);
    const read = (key: string): unknown => Object.hasOwn(criteria,key) ? own(criteria,key,error) : undefined;
    const pageInput: Record<string,unknown> = {};
    for (const key of ['page','limit']) if (Object.hasOwn(criteria,key)) pageInput[key] = read(key);
    const f = parseNumberedPage(pageInput);
    const search = read('search'), tier = read('tierType'), popular = read('isPopular'), enabled = read('active');
    const sortBy = read('sortBy') ?? 'id', sortOrder = read('sortOrder') ?? 'ASC';
    if (search !== undefined && (typeof search !== 'string' || search.trim().length > 100)) throw new InternalServerErrorException(error);
    if (popular !== undefined && typeof popular !== 'boolean') throw new InternalServerErrorException(error);
    if (enabled !== undefined && typeof enabled !== 'boolean') throw new InternalServerErrorException(error);
    if (typeof sortBy !== 'string' || !Object.hasOwn(SORT_COLUMN_MAP,sortBy) || (sortOrder !== 'ASC' && sortOrder !== 'DESC')) throw new InternalServerErrorException(error);
    const tiers: Readonly<Record<string,string>> = Object.freeze({Starter:'STARTER',Professional:'PROFESSIONAL',Enterprise:'ENTERPRISE',Custom:'CUSTOM'});
    if (tier !== undefined && (typeof tier !== 'string' || !Object.hasOwn(tiers,tier))) throw new InternalServerErrorException(error);
    const searchPattern = typeof search === 'string' && search.trim() ? `%${escapePlanLikePattern(search.trim())}%` : null;
    const tierType = typeof tier === 'string' ? tiers[tier] : null;
    const isPopular = popular ?? null, active = enabled ?? null;
    const sortColumn = SORT_COLUMN_MAP[sortBy], sortDir = sortOrder;
    await this.verifyReadIsolation(q);

    const whereClause = `${GUARD}
      AND ($2::text IS NULL OR name ILIKE $2 ESCAPE '\\')
      AND ($3::text IS NULL OR tier_type = $3)
      AND ($4::boolean IS NULL OR is_popular = $4)
      AND ($5::boolean IS NULL OR active = $5)`;
    const filterParams: unknown[] = [this.masterDatabase, searchPattern, tierType, isPopular, active];

    const countRows = await q.query(
      `SELECT count(*)::text AS total FROM public.superadmin_saas_plans WHERE ${whereClause}`,
      filterParams,
    );
    if (!Array.isArray(countRows) || countRows.length !== 1) throw new InternalServerErrorException('PLANS.ROWS.INVALID');
    const rawTotal = own(countRows[0], 'total');
    if (typeof rawTotal !== 'string' || !/^(0|[1-9][0-9]*)$/.test(rawTotal) || rawTotal.length > 16 || BigInt(rawTotal) > BigInt(Number.MAX_SAFE_INTEGER)) throw new InternalServerErrorException('PLANS.ROWS.INVALID');

    const total = Number(rawTotal);
    const meta = buildPaginationMeta(total, f.page, f.limit);
    const rows = await q.query(
      `SELECT ${COLUMNS} FROM public.superadmin_saas_plans WHERE ${whereClause} ORDER BY ${sortColumn} ${sortDir}, id ASC LIMIT $6 OFFSET $7`,
      [...filterParams, f.limit, f.offset],
    );
    if (!Array.isArray(rows) || rows.length !== Math.min(f.limit,Math.max(0,total-f.offset))) throw new InternalServerErrorException('PLANS.ROWS.INVALID');
    const items: PlanSnapshot[] = [];
    const ids = new Set<string>();
    for (let i=0;i<rows.length;i++) {
      const descriptor=Object.getOwnPropertyDescriptor(rows,String(i));
      if (!descriptor || !('value' in descriptor)) throw new InternalServerErrorException('PLANS.ROWS.INVALID');
      const item=mapPlanSnapshot(descriptor.value);
      if (ids.has(item.id)) throw new InternalServerErrorException('PLANS.ROWS.INVALID');
      ids.add(item.id);items.push(item);
    }
    return Object.freeze({ items: Object.freeze(items), meta });
  }
}
