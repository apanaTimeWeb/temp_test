// RESPONSIBILITY: Owner-local parameterized search and filter queries on MASTER_DB superadmin_saas_promotions (Rule 7, Rule 17, Rule 92).
// FLOW: services -> SuperadminPlansPromotionsSearchRepository -> PostgreSQL (superadmin_saas_promotions)

import { InternalServerErrorException } from '@nestjs/common';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import { mapPromotion, own, type PromotionSnapshot } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-snapshot.domain.js';
import { escapePromoLikePattern } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-repositories/superadmin-plans-promotions-summary.helpers.js';

import type { NumberedPage } from '@/core/types/pagination.types.js';
import type { PromotionFilterCriteria } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-types/superadmin-plans-promotions-types.js';

export interface PromotionSearchQueryRunner {
  query(sql: string, parameters?: unknown[]): Promise<unknown>;
}

const COLUMNS =
  'id::text AS id,code,description,active,discount_kind,discount_amount_minor::text AS discount_amount_minor,currency,discount_percent::text AS discount_percent,expires_at,max_uses,applicable_plan_ids,revision';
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
    const error = 'VALIDATION.DTO.FAILED';
    const allowed = ['page', 'limit', 'search', 'active', 'discountKind', 'sortBy', 'sortOrder'];
    if (
      !criteria ||
      typeof criteria !== 'object' ||
      Array.isArray(criteria) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(criteria)) ||
      Reflect.ownKeys(criteria).some((k) => typeof k !== 'string' || !allowed.includes(k))
    ) {
      throw new InternalServerErrorException(error);
    }
    const read = (key: string): unknown => (Object.hasOwn(criteria, key) ? own(criteria, key, error) : undefined);
    const pageInput: Record<string, unknown> = {};
    for (const key of ['page', 'limit']) {
      if (Object.hasOwn(criteria, key)) pageInput[key] = read(key);
    }
    const f = parseNumberedPage(pageInput);
    const search = read('search');
    const enabled = read('active');
    const kind = read('discountKind');
    const sortBy = read('sortBy') ?? 'id';
    const sortOrder = read('sortOrder') ?? 'ASC';

    if (search !== undefined && (typeof search !== 'string' || search.trim().length > 100)) {
      throw new InternalServerErrorException(error);
    }
    if (enabled !== undefined && typeof enabled !== 'boolean') {
      throw new InternalServerErrorException(error);
    }
    if (kind !== undefined && kind !== 'FIXED' && kind !== 'PERCENT') {
      throw new InternalServerErrorException(error);
    }
    if (
      typeof sortBy !== 'string' ||
      !Object.hasOwn(SORT_COLUMN_MAP, sortBy) ||
      (sortOrder !== 'ASC' && sortOrder !== 'DESC')
    ) {
      throw new InternalServerErrorException(error);
    }

    const searchPattern =
      typeof search === 'string' && search.trim().length > 0 ? `%${escapePromoLikePattern(search.trim())}%` : null;
    const active = enabled ?? null;
    const discountKind = kind ?? null;
    const sortColumn = SORT_COLUMN_MAP[sortBy];
    const sortDir = sortOrder;
    await this.verifyReadIsolation(q);

    const whereClause = `${GUARD}
      AND ($2::text IS NULL OR code ILIKE $2 ESCAPE '\\')
      AND ($3::boolean IS NULL OR active = $3)
      AND ($4::text IS NULL OR discount_kind = $4)`;
    const filterParams: unknown[] = [this.masterDatabase, searchPattern, active, discountKind];

    const countRows = await q.query(
      `SELECT count(*)::text AS total FROM public.superadmin_saas_promotions WHERE ${whereClause}`,
      filterParams,
    );
    if (!Array.isArray(countRows) || countRows.length !== 1) throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
    const rawTotal = own(countRows[0], 'total');
    if (
      typeof rawTotal !== 'string' ||
      !/^(0|[1-9][0-9]*)$/.test(rawTotal) ||
      rawTotal.length > 16 ||
      BigInt(rawTotal) > BigInt(Number.MAX_SAFE_INTEGER)
    ) {
      throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
    }

    const total = Number(rawTotal);
    const meta = buildPaginationMeta(total, f.page, f.limit);
    const rows = await q.query(
      `SELECT ${COLUMNS} FROM public.superadmin_saas_promotions WHERE ${whereClause} ORDER BY ${sortColumn} ${sortDir}, id ASC LIMIT $5 OFFSET $6`,
      [...filterParams, f.limit, f.offset],
    );
    if (!Array.isArray(rows) || rows.length !== Math.min(f.limit, Math.max(0, total - f.offset))) {
      throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
    }

    const items: PromotionSnapshot[] = [];
    const ids = new Set<string>();
    for (let i = 0; i < rows.length; i++) {
      const descriptor = Object.getOwnPropertyDescriptor(rows, String(i));
      if (!descriptor || !('value' in descriptor)) throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
      const item = mapPromotion(descriptor.value);
      if (ids.has(item.id)) throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
      ids.add(item.id);
      items.push(item);
    }
    return Object.freeze({ items: Object.freeze(items), meta });
  }
}
