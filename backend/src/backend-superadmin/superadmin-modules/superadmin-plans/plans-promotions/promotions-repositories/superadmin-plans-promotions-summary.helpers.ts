// RESPONSIBILITY: Parameterized filter builders, catalog-wide summary computation, and plan-option projection helpers for plans-promotions.
// FLOW: SuperadminPlansPromotionsHttpBoundary | ReadRepository -> superadmin-plans-promotions-summary.helpers.ts

import { InternalServerErrorException } from '@nestjs/common';

import { own, uuid } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-snapshot.domain.js';

export type PromoStatusFilter = 'ACTIVE' | 'INACTIVE' | 'EXPIRED';

export interface PromotionsCatalogSummary {
  readonly totalPromotions: number;
  readonly activeCount: number;
  readonly inactiveCount: number;
  readonly expiredCount: number;
  readonly totalUses: number;
  readonly totalMaxUses: number;
}

export interface PromotionPlanOption {
  readonly id: string;
  readonly name: string;
  readonly tierType: string | null;
  readonly currency: string;
  readonly monthlyMinor: string;
}

export function normalizePromoStatusFilter(raw: unknown): PromoStatusFilter | null {
  if (raw === undefined || raw === null || raw === '') return null;
  if (typeof raw !== 'string') throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
  const upper = raw.trim().toUpperCase();
  if (upper === 'ALL') return null;
  if (upper === 'ACTIVE' || upper === 'INACTIVE' || upper === 'EXPIRED') return upper;
  throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
}

export function normalizeLegacyActiveFilter(raw: unknown): PromoStatusFilter | null {
  if (raw === undefined || raw === null || raw === '') return null;
  if (raw === true || raw === 'true') return 'ACTIVE';
  if (raw === false || raw === 'false') return 'INACTIVE';
  throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
}

export function normalizePromoSearch(raw: unknown): string | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== 'string' || raw.length > 64 || /[\x00-\x1f\x7f]/.test(raw)) {
    throw new InternalServerErrorException('VALIDATION.DTO.FAILED');
  }
  const trimmed = raw.trim();
  return trimmed.length === 0 ? null : trimmed;
}

export function escapePromoLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

export function buildPromoListWhereClause(
  baseGuardSql: string,
  masterDatabase: string,
  search: string | null,
  statusFilter: PromoStatusFilter | null,
): Readonly<{ whereSql: string; params: readonly unknown[] }> {
  const parts: string[] = [baseGuardSql];
  const params: unknown[] = [masterDatabase];
  if (search !== null) {
    params.push(`%${escapePromoLikePattern(search)}%`);
    const idx = params.length;
    parts.push(`(code ILIKE $${idx} ESCAPE '\\' OR COALESCE(description,'') ILIKE $${idx} ESCAPE '\\')`);
  }
  if (statusFilter === 'ACTIVE') {
    parts.push('active = TRUE AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP)');
  } else if (statusFilter === 'INACTIVE') {
    parts.push('active = FALSE');
  } else if (statusFilter === 'EXPIRED') {
    parts.push('active = TRUE AND expires_at IS NOT NULL AND expires_at <= CURRENT_TIMESTAMP');
  }
  return Object.freeze({ whereSql: parts.join(' AND '), params: Object.freeze(params) });
}

export function computePromotionsSummary(row: unknown): PromotionsCatalogSummary {
  const readInt = (k: string): number => {
    const raw = own(row, k, 'PROMOTIONS.ROWS.INVALID');
    if (typeof raw === 'number' && Number.isInteger(raw) && raw >= 0) return raw;
    if (typeof raw === 'string' && /^(0|[1-9][0-9]*)$/.test(raw) && raw.length <= 16) {
      const n = BigInt(raw);
      if (n <= BigInt(Number.MAX_SAFE_INTEGER)) return Number(n);
    }
    throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
  };
  return Object.freeze({
    totalPromotions: readInt('total_promotions'),
    activeCount: readInt('active_count'),
    inactiveCount: readInt('inactive_count'),
    expiredCount: readInt('expired_count'),
    totalUses: readInt('total_uses'),
    totalMaxUses: readInt('total_max_uses'),
  });
}

export function normalizePlanOptions(rows: unknown): readonly PromotionPlanOption[] {
  if (!Array.isArray(rows) || rows.length > 100) throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
  const items: PromotionPlanOption[] = [];
  for (const row of rows) {
    const id = own(row, 'id', 'PROMOTIONS.ROWS.INVALID');
    const name = own(row, 'name', 'PROMOTIONS.ROWS.INVALID');
    const tierType = own(row, 'tier_type', 'PROMOTIONS.ROWS.INVALID');
    const currency = own(row, 'currency', 'PROMOTIONS.ROWS.INVALID');
    const monthlyMinor = own(row, 'monthly_minor', 'PROMOTIONS.ROWS.INVALID');
    if (!uuid(id) || typeof name !== 'string' || typeof currency !== 'string' || typeof monthlyMinor !== 'string') {
      throw new InternalServerErrorException('PROMOTIONS.ROWS.INVALID');
    }
    items.push(Object.freeze({
      id,
      name,
      tierType: typeof tierType === 'string' ? tierType : null,
      currency: currency.trim() || 'INR',
      monthlyMinor,
    }));
  }
  return Object.freeze(items);
}
