// RESPONSIBILITY: Owner-local parameterized search and filter queries on MASTER_DB superadmin_saas_promotions (Rule 7, Rule 17, Rule 92).
// FLOW: ListQueryService -> superadmin-plans-promotions-search.repository.ts -> NumberedPage<PromotionSnapshot>.

import { mapPromotion, own, type PromotionSnapshot } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-snapshot.domain.js';
import { InternalServerErrorException } from '@nestjs/common';
import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';
import type { NumberedPage } from '@/core/types/pagination.types.js';
import type { PromotionFilterCriteria } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-types/superadmin-plans-promotions-types.js';

export interface PromotionSearchQueryRunner {
  query(sql: string, parameters?: unknown[]): Promise<unknown>;
}

const COLUMNS =
  'id::text AS id,code,description,active,discount_kind,discount_amount_minor::text AS discount_amount_minor,currency,discount_percent::text AS discount_percent,expires_at,max_uses,revision';
const GUARD =
  "deleted_at IS NULL AND current_database()=$1 AND current_setting('transaction_read_only',true)='on' AND current_setting('transaction_isolation',true)='repeatable read'";

const SORT_COLUMN_MAP: Readonly<Record<string, string>> = Object.freeze({
  id: 'id',
  code: 'code',
  expiresAt: 'expires_at',
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

/**
 * Filtered, sorted, and paginated search repository for `superadmin_saas_promotions`.
 * Intent: Execute server-side filtering (`search`, `active`, `discountKind`) safely with allowlisted sorting.
 * Edge Cases: Rejects unallowlisted sort columns and validates exact DB read-only repeatable-read isolation.
 * Side Effects: None (read-only query).
 * AI Notes: Always preserves `deleted_at IS NULL` soft-delete boundary (Rule 29).
 */
export class SuperadminPlansPromotionsSearchRepository {
  constructor(private readonly masterDatabase: string) {
    if (!/^[a-z][a-z0-9_]{0,62}$/.test(masterDatabase)) {
      throw new InternalServerErrorException('PROMOTIONS.DATABASE.CONFIG_INVALID');
    }
  }

  private async verifyReadIsolation(q: PromotionSearchQueryRunner): Promise<void> {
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
      throw new InternalServerErrorException('PROMOTIONS.DATABASE.IDENTITY_MISMATCH');
    }
  }

  /**
   * Executes a filtered, sorted, paginated search on `superadmin_saas_promotions`.
   * @param q Verified read-only QueryRunner.
   * @param criteria Filter and pagination options.
   */
  async searchPage(
    q: PromotionSearchQueryRunner,
    criteria: Partial<PromotionFilterCriteria>,
  ): Promise<NumberedPage<PromotionSnapshot>> {
    const f = parseNumberedPage({ page: criteria.page, limit: criteria.limit });
    await this.verifyReadIsolation(q);

    const searchPattern = criteria.search && criteria.search.trim().length > 0 ? `%${criteria.search.trim()}%` : null;
    const active = typeof criteria.active === 'boolean' ? criteria.active : null;
    const discountKind = criteria.discountKind ?? null;

    const sortColumn = SORT_COLUMN_MAP[criteria.sortBy ?? 'id'] ?? 'id';
    const sortDir = criteria.sortOrder === 'DESC' ? 'DESC' : 'ASC';

    const whereClause = `${GUARD}
      AND ($2::text IS NULL OR code ILIKE $2)
      AND ($3::boolean IS NULL OR active = $3)
      AND ($4::text IS NULL OR discount_kind = $4)`;
    const filterParams: unknown[] = [this.masterDatabase, searchPattern, active, discountKind];

    const countRows = await q.query(
      `SELECT count(*)::text AS total FROM public.superadmin_saas_promotions WHERE ${whereClause}`,
      filterParams,
    );
    if (!Array.isArray(countRows) || countRows.length !== 1) throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
    const rawTotal = own(countRows[0], 'total');
    if (typeof rawTotal !== 'string' || !/^(0|[1-9][0-9]*)$/.test(rawTotal)) throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');

    const total = Number(rawTotal);
    const meta = buildPaginationMeta(total, f.page, f.limit);
    const rows = await q.query(
      `SELECT ${COLUMNS} FROM public.superadmin_saas_promotions WHERE ${whereClause} ORDER BY ${sortColumn} ${sortDir}, id ASC LIMIT $5 OFFSET $6`,
      [...filterParams, f.limit, f.offset],
    );
    if (!Array.isArray(rows)) throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');

    const items = rows.map((row) => mapPromotion(row));
    return Object.freeze({ items: Object.freeze(items), meta });
  }
}
