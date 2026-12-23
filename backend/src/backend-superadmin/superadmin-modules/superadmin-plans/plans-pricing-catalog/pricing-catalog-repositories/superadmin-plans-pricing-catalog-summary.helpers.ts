// RESPONSIBILITY: Pure SQL filter builder and BigInt-safe catalog summary calculator for plans-pricing-catalog reads (Rule 75 <= 120L).
// FLOW: SuperadminPlansPricingCatalogReadRepository -> superadmin-plans-pricing-catalog-summary.helpers.ts

export type PlanTierWire = 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE' | 'CUSTOM';
export interface PlanListFilters { readonly search?: string; readonly tierType?: PlanTierWire; }
export interface PricingCatalogSummary {
  readonly totalPlans: number;
  readonly activePlans: number;
  readonly popularPlanName: string | null;
  readonly minMonthlyMinor: string | null;
  readonly maxMemberLimit: number | null;
  readonly maxMemberTierType: PlanTierWire | null;
  readonly halfYearlyDiscountMinPct: number | null;
  readonly halfYearlyDiscountMaxPct: number | null;
  readonly yearlyDiscountMinPct: number | null;
  readonly yearlyDiscountMaxPct: number | null;
  readonly activeSubscriberCounts: Readonly<Record<string, number>>;
}
export interface SummaryPlanRow {
  readonly id?: unknown; readonly name?: unknown; readonly active?: unknown; readonly is_popular?: unknown;
  readonly monthly_minor?: unknown; readonly half_yearly_minor?: unknown; readonly yearly_minor?: unknown;
  readonly member_limit?: unknown; readonly tier_type?: unknown;
}
export interface SummarySubscriberRow { readonly plan_id?: unknown; readonly cnt?: unknown; }

export function normalizeTierTypeFilter(raw: unknown): PlanTierWire | null {
  if (typeof raw !== 'string') return null;
  const upper = raw.trim().toUpperCase();
  return upper === 'STARTER' || upper === 'PROFESSIONAL' || upper === 'ENTERPRISE' || upper === 'CUSTOM' ? upper : null;
}

export function escapePlanLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function buildPlanListWhereClause(
  baseGuard: string,
  dbName: string,
  filters?: PlanListFilters,
): { whereSql: string; params: unknown[] } {
  const parts: string[] = [baseGuard];
  const params: unknown[] = [dbName];
  const search = filters?.search?.trim();
  if (search) {
    params.push(`%${escapePlanLikePattern(search)}%`);
    const idx = params.length;
    parts.push(`(name ILIKE $${idx} ESCAPE '\\' OR COALESCE(tier_type, '') ILIKE $${idx} ESCAPE '\\')`);
  }
  if (filters?.tierType) {
    params.push(filters.tierType);
    parts.push(`tier_type = $${params.length}`);
  }
  return { whereSql: parts.join(' AND '), params };
}

export function computePlanDiscountPct(monthlyMinor: string, cycleMinor: string | null, months: number): number | null {
  if (!cycleMinor || !/^(0|[1-9][0-9]{0,18})$/.test(monthlyMinor) || !/^(0|[1-9][0-9]{0,18})$/.test(cycleMinor)) return null;
  const monthly = BigInt(monthlyMinor);
  const cycle = BigInt(cycleMinor);
  const full = monthly * BigInt(months);
  if (full <= 0n || cycle <= 0n || cycle >= full) return null;
  return Number(((full - cycle) * 100n + full / 2n) / full);
}

export function computeCatalogSummary(
  planRows: readonly SummaryPlanRow[],
  subscriberRows: readonly SummarySubscriberRow[],
): PricingCatalogSummary {
  const counts: Record<string, number> = {};
  for (const row of subscriberRows) {
    const planId = typeof row.plan_id === 'string' ? row.plan_id : '';
    const cnt = Number(row.cnt ?? 0);
    if (planId && Number.isFinite(cnt) && cnt > 0) counts[planId] = Math.trunc(cnt);
  }
  const activeRows = planRows.filter((r) => r.active === true);
  const popularRow = activeRows.find((r) => r.is_popular === true) ?? null;
  let minMonthly: bigint | null = null;
  let maxMembers: number | null = null;
  let maxMemberTierType: PlanTierWire | null = null;
  const halfDiscounts: number[] = [];
  const yearDiscounts: number[] = [];
  for (const r of activeRows) {
    const mStr = typeof r.monthly_minor === 'string' ? r.monthly_minor : null;
    if (mStr && /^(0|[1-9][0-9]{0,18})$/.test(mStr)) {
      const mVal = BigInt(mStr);
      if (minMonthly === null || mVal < minMonthly) minMonthly = mVal;
      const hy = typeof r.half_yearly_minor === 'string' ? computePlanDiscountPct(mStr, r.half_yearly_minor, 6) : null;
      const yr = typeof r.yearly_minor === 'string' ? computePlanDiscountPct(mStr, r.yearly_minor, 12) : null;
      if (hy !== null) halfDiscounts.push(hy);
      if (yr !== null) yearDiscounts.push(yr);
    }
    if (typeof r.member_limit === 'number' && Number.isFinite(r.member_limit) && (maxMembers === null || r.member_limit > maxMembers)) {
      maxMembers = r.member_limit;
      maxMemberTierType = normalizeTierTypeFilter(r.tier_type);
    }
  }
  return Object.freeze({
    totalPlans: planRows.length,
    activePlans: activeRows.length,
    popularPlanName: popularRow && typeof popularRow.name === 'string' ? popularRow.name : null,
    minMonthlyMinor: minMonthly !== null ? minMonthly.toString() : null,
    maxMemberLimit: maxMembers,
    maxMemberTierType,
    halfYearlyDiscountMinPct: halfDiscounts.length ? Math.min(...halfDiscounts) : null,
    halfYearlyDiscountMaxPct: halfDiscounts.length ? Math.max(...halfDiscounts) : null,
    yearlyDiscountMinPct: yearDiscounts.length ? Math.min(...yearDiscounts) : null,
    yearlyDiscountMaxPct: yearDiscounts.length ? Math.max(...yearDiscounts) : null,
    activeSubscriberCounts: Object.freeze(counts),
  });
}
