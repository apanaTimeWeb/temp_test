// RESPONSIBILITY: Owner-local read-only queries of MASTER_DB promotions, redemptions usage counts, catalog-wide summary, and plan options.
// FLOW: QueryActivationService | ReadService -> ReadRepository -> PostgreSQL (superadmin_saas_promotions, superadmin_plans_promotion_redemptions, superadmin_saas_plans)

import { InternalServerErrorException } from '@nestjs/common';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import { mapPromotion, own, page, uuid, type PromotionSnapshot } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-snapshot.domain.js';
import {
  buildPromoListWhereClause,
  computePromotionsSummary,
  normalizePlanOptions,
  normalizePromoSearch,
  normalizePromoStatusFilter,
  type PromotionPlanOption,
  type PromotionsCatalogSummary,
  type PromoStatusFilter,
} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-repositories/superadmin-plans-promotions-summary.helpers.js';

import type { NumberedPage } from '@/core/types/pagination.types.js';

export interface PromotionQuery { query(sql: string, parameters?: unknown[]): Promise<unknown>; }
export interface PromotionPage { readonly items: readonly PromotionSnapshot[]; readonly nextAfterId: string | null; }
export interface PromotionListItem extends PromotionSnapshot { readonly usesCount: number; }
export interface PromotionNumberedPage extends NumberedPage<PromotionListItem> {
  readonly summary: PromotionsCatalogSummary;
}
export interface PromotionListFilterInput {
  readonly page?: unknown;
  readonly limit?: unknown;
  readonly search?: unknown;
  readonly status?: PromoStatusFilter | null;
}

const columns = 'id::text AS id,code,description,active,discount_kind,discount_amount_minor::text AS discount_amount_minor,currency,discount_percent::text AS discount_percent,expires_at,max_uses,applicable_plan_ids,revision';
const usageCol = '(SELECT COUNT(*)::int FROM public.superadmin_plans_promotion_redemptions r WHERE r.promotion_id=p.id) AS uses_count';
const guard = "deleted_at IS NULL AND current_database()=$1 AND current_setting('transaction_read_only',true)='on' AND current_setting('transaction_isolation',true)='repeatable read'";
const SUMMARY_SQL = `SELECT COUNT(*)::int AS total_promotions,
  COUNT(*) FILTER (WHERE active = TRUE AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP))::int AS active_count,
  COUNT(*) FILTER (WHERE active = FALSE)::int AS inactive_count,
  COUNT(*) FILTER (WHERE active = TRUE AND expires_at IS NOT NULL AND expires_at <= CURRENT_TIMESTAMP)::int AS expired_count,
  COALESCE((SELECT COUNT(*)::int FROM public.superadmin_plans_promotion_redemptions r INNER JOIN public.superadmin_saas_promotions sp ON sp.id=r.promotion_id WHERE sp.deleted_at IS NULL),0)::int AS total_uses,
  COALESCE(SUM(COALESCE(max_uses,0)),0)::bigint::text AS total_max_uses
  FROM public.superadmin_saas_promotions WHERE ${guard}`;

function parseUsesCount(row: unknown): number {
  if (!row || typeof row !== 'object' || !Object.hasOwn(row, 'uses_count')) return 0;
  const raw = own(row, 'uses_count', 'PROMOTIONS.ROWS.INVALID');
  if (typeof raw === 'number' && Number.isInteger(raw) && raw >= 0) return raw;
  if (typeof raw === 'string' && /^(0|[1-9][0-9]*)$/.test(raw)) return Number(raw);
  throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
}

export class SuperadminPlansPromotionsReadRepository {
  constructor(private readonly masterDatabase: string) {
    if (!/^[a-z][a-z0-9_]{0,62}$/.test(masterDatabase)) throw new InternalServerErrorException('PROMOTIONS.DATABASE.CONFIG_INVALID');
  }

  private async verify(q: PromotionQuery): Promise<void> {
    const r = await q.query("SELECT current_database() AS database_name,current_setting('transaction_read_only',true) AS read_only,current_setting('transaction_isolation',true) AS isolation");
    if (!Array.isArray(r) || r.length !== 1 || own(r[0], 'database_name') !== this.masterDatabase || own(r[0], 'read_only') !== 'on' || own(r[0], 'isolation') !== 'repeatable read') {
      throw new InternalServerErrorException('PROMOTIONS.DATABASE.IDENTITY_MISMATCH');
    }
  }

  async list(q: PromotionQuery, input: unknown): Promise<PromotionPage> {
    const f = page(input);
    await this.verify(q);
    const rows = await q.query(
      `SELECT ${columns} FROM public.superadmin_saas_promotions WHERE ${guard} AND ($2::uuid IS NULL OR id>$2::uuid) ORDER BY id ASC LIMIT $3`,
      [this.masterDatabase, f.afterId, f.limit + 1],
    );
    if (!Array.isArray(rows) || rows.length > f.limit + 1) throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
    const items: PromotionSnapshot[] = [];
    let prev = f.afterId;
    for (let i = 0; i < rows.length; i++) {
      const d = Object.getOwnPropertyDescriptor(rows, String(i));
      if (!d || !('value' in d)) throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
      const row = mapPromotion(d.value);
      if (prev !== null && row.id <= prev) throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
      prev = row.id;
      items.push(row);
    }
    const more = items.length > f.limit;
    if (more) items.pop();
    return Object.freeze({ items: Object.freeze(items), nextAfterId: more ? items[items.length - 1].id : null });
  }

  async getSummary(q: PromotionQuery): Promise<PromotionsCatalogSummary> {
    const rows = await q.query(SUMMARY_SQL, [this.masterDatabase]);
    if (!Array.isArray(rows) || rows.length !== 1) throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
    return computePromotionsSummary(rows[0]);
  }

  async listPage(q: PromotionQuery, input: PromotionListFilterInput): Promise<PromotionNumberedPage> {
    const f = parseNumberedPage({
      ...(input.page !== undefined ? { page: input.page } : {}),
      ...(input.limit !== undefined ? { limit: input.limit } : {}),
    });
    const search = normalizePromoSearch(input.search);
    const statusFilter = input.status ?? normalizePromoStatusFilter(undefined);
    await this.verify(q);
    const { whereSql, params } = buildPromoListWhereClause(guard, this.masterDatabase, search, statusFilter);
    const count = await q.query(`SELECT count(*)::text AS total FROM public.superadmin_saas_promotions WHERE ${whereSql}`, [...params]);
    if (!Array.isArray(count) || count.length !== 1) throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
    const raw = own(count[0], 'total');
    if (typeof raw !== 'string' || !/^(0|[1-9][0-9]*)$/.test(raw) || raw.length > 16 || BigInt(raw) > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
    }
    const total = Number(raw);
    const meta = buildPaginationMeta(total, f.page, f.limit);
    const limitIdx = params.length + 1;
    const offsetIdx = params.length + 2;
    const rows = await q.query(
      `SELECT ${columns},${usageCol} FROM public.superadmin_saas_promotions p WHERE ${whereSql} ORDER BY p.id ASC LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      [...params, f.limit, f.offset],
    );
    if (!Array.isArray(rows) || rows.length !== Math.min(f.limit, Math.max(0, total - f.offset))) {
      throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
    }
    const items: PromotionListItem[] = [];
    let previous = '';
    for (const row of rows) {
      const snap = mapPromotion(row);
      if (snap.id <= previous) throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
      previous = snap.id;
      items.push(Object.freeze({ ...snap, usesCount: parseUsesCount(row) }));
    }
    const summaryRows = await q.query(SUMMARY_SQL, [this.masterDatabase]);
    const summary = Array.isArray(summaryRows) && summaryRows.length === 1 && Object.hasOwn(summaryRows[0] as object, 'total_promotions')
      ? computePromotionsSummary(summaryRows[0])
      : Object.freeze({ totalPromotions: total, activeCount: 0, inactiveCount: 0, expiredCount: 0, totalUses: 0, totalMaxUses: 0 });
    return Object.freeze({ items: Object.freeze(items), meta, summary });
  }

  async find(q: PromotionQuery, id: unknown): Promise<PromotionSnapshot | null> {
    if (!uuid(id)) throw new InternalServerErrorException('PROMOTIONS.ID.INVALID');
    await this.verify(q);
    const rows = await q.query(`SELECT ${columns} FROM public.superadmin_saas_promotions WHERE ${guard} AND id=$2::uuid LIMIT 2`, [this.masterDatabase, id]);
    if (!Array.isArray(rows) || rows.length > 1) throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
    if (!rows.length) return null;
    const d = Object.getOwnPropertyDescriptor(rows, '0');
    if (!d || !('value' in d)) throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
    const row = mapPromotion(d.value);
    if (row.id !== id) throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
    return row;
  }

  async findWithUsage(q: PromotionQuery, id: unknown): Promise<PromotionListItem | null> {
    if (!uuid(id)) throw new InternalServerErrorException('PROMOTIONS.ID.INVALID');
    await this.verify(q);
    const rows = await q.query(`SELECT ${columns},${usageCol} FROM public.superadmin_saas_promotions p WHERE ${guard} AND p.id=$2::uuid LIMIT 2`, [this.masterDatabase, id]);
    if (!Array.isArray(rows) || rows.length > 1) throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
    if (!rows.length) return null;
    const d = Object.getOwnPropertyDescriptor(rows, '0');
    if (!d || !('value' in d)) throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
    const snap = mapPromotion(d.value);
    if (snap.id !== id) throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
    return Object.freeze({ ...snap, usesCount: parseUsesCount(d.value) });
  }

  async listPlanOptions(q: PromotionQuery): Promise<readonly PromotionPlanOption[]> {
    await this.verify(q);
    const rows = await q.query(
      `SELECT id::text AS id, name, tier_type, currency, monthly_minor::text AS monthly_minor
       FROM public.superadmin_saas_plans
       WHERE deleted_at IS NULL AND active = TRUE AND current_database()=$1
       ORDER BY monthly_minor ASC, name ASC, id ASC LIMIT 100`,
      [this.masterDatabase],
    );
    return normalizePlanOptions(rows);
  }
}
