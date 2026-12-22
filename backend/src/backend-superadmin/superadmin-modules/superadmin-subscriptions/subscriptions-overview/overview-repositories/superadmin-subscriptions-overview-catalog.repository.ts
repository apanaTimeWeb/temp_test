// RESPONSIBILITY: Read-only PostgreSQL catalog/promotion lookup helpers for subscriptions-overview.
// FLOW: SearchRepository -> superadmin-subscriptions-overview-catalog.repository.ts -> PostgreSQL (superadmin_saas_plans, superadmin_saas_promotions, superadmin_plans_promotion_redemptions)

import type { DataSource } from 'typeorm';

import {
  SuperadminSubscriptionsOverviewNotFoundException,
  SuperadminSubscriptionsOverviewValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-exceptions/superadmin-subscriptions-overview-exceptions.js';
import { mapOverviewPgError } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.helpers.js';
import type { SuperadminSubscriptionPromotionQuote } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

export async function queryPlansCatalogAsync(ds: DataSource): Promise<readonly Record<string, unknown>[]> {
  try {
    const rows = (await ds.query(
      `SELECT id::text AS id, name, currency, monthly_minor, yearly_minor, half_yearly_minor,
              branch_limit, member_limit, admin_limit, staff_limit, tier_type, is_popular, active
       FROM public.superadmin_saas_plans
       WHERE deleted_at IS NULL AND active = TRUE
       ORDER BY monthly_minor ASC, name ASC, id ASC
       LIMIT 100`,
    )) as Array<Record<string, unknown>>;
    return rows.map((row) => ({
      id: String(row.id ?? ''),
      name: String(row.name ?? ''),
      planName: String(row.name ?? ''),
      tierType: String(row.tier_type ?? 'STARTER'),
      currency: String(row.currency ?? 'INR'),
      monthlyPriceMinor: Number(row.monthly_minor ?? 0),
      monthlyPrice: Math.round(Number(row.monthly_minor ?? 0) / 100),
      yearlyPriceMinor: row.yearly_minor != null ? Number(row.yearly_minor) : null,
      halfYearlyPriceMinor: row.half_yearly_minor != null ? Number(row.half_yearly_minor) : null,
      branchLimit: Number(row.branch_limit ?? 1),
      maxBranches: Number(row.branch_limit ?? 1),
      memberLimit: row.member_limit != null ? Number(row.member_limit) : null,
      adminLimit: row.admin_limit != null ? Number(row.admin_limit) : null,
      staffLimit: row.staff_limit != null ? Number(row.staff_limit) : null,
      isPopular: Boolean(row.is_popular),
      active: Boolean(row.active),
    }));
  } catch (err) {
    mapOverviewPgError(err, 'SUBSCRIPTIONS.OVERVIEW.PLANS_QUERY_FAILED');
  }
}

export async function queryLibrariesCatalogAsync(ds: DataSource): Promise<readonly Record<string, unknown>[]> {
  try {
    const rows = (await ds.query(
      `SELECT id::text AS id, name, code, city, contact_email, status
       FROM public.libraries
       WHERE deleted_at IS NULL
       ORDER BY name ASC, id ASC
       LIMIT 200`,
    )) as Array<Record<string, unknown>>;
    return rows.map((row) => ({
      id: String(row.id ?? ''),
      name: String(row.name ?? ''),
      code: String(row.code ?? ''),
      city: String(row.city ?? ''),
      contactEmail: typeof row.contact_email === 'string' ? row.contact_email : null,
      status: String(row.status ?? 'ACTIVE'),
    }));
  } catch (err) {
    mapOverviewPgError(err, 'SUBSCRIPTIONS.OVERVIEW.LIBRARIES_QUERY_FAILED');
  }
}

export async function queryValidatePromotionAsync(
  ds: DataSource,
  rawCode: string,
  basePriceMajor = 0,
): Promise<SuperadminSubscriptionPromotionQuote> {
  const cleanCode = rawCode.trim();
  if (!cleanCode) {
    throw new SuperadminSubscriptionsOverviewValidationException('SUBSCRIPTIONS.OVERVIEW.PROMO_CODE_REQUIRED');
  }
  try {
    const rows = (await ds.query(
      `SELECT p.id::text AS id, p.code, p.description, p.active, p.discount_kind,
              p.discount_amount_minor::text AS discount_amount_minor, p.currency,
              p.discount_percent::text AS discount_percent, p.expires_at::text AS expires_at,
              p.max_uses, (p.expires_at IS NOT NULL AND p.expires_at < NOW()) AS is_expired,
              (SELECT COUNT(*)::int FROM public.superadmin_plans_promotion_redemptions r WHERE r.promotion_id = p.id) AS redemption_count
       FROM public.superadmin_saas_promotions p
       WHERE UPPER(BTRIM(p.code)) = UPPER(BTRIM($1)) AND p.deleted_at IS NULL
       LIMIT 1`,
      [cleanCode],
    )) as Array<{
      id: string;
      code: string;
      description: string | null;
      active: boolean;
      discount_kind: string;
      discount_amount_minor: string | null;
      currency: string | null;
      discount_percent: string | null;
      expires_at: string | null;
      max_uses: number | null;
      is_expired: boolean;
      redemption_count: number;
    }>;

    const promo = rows[0];
    if (!promo) throw new SuperadminSubscriptionsOverviewNotFoundException(cleanCode.toUpperCase());
    if (!promo.active) throw new SuperadminSubscriptionsOverviewValidationException(`Promo code "${promo.code}" is inactive`);
    if (promo.is_expired) throw new SuperadminSubscriptionsOverviewValidationException(`Promo code "${promo.code}" has expired`);
    if (promo.max_uses !== null && Number(promo.redemption_count) >= Number(promo.max_uses)) {
      throw new SuperadminSubscriptionsOverviewValidationException(
        `Promo code "${promo.code}" has reached its maximum usage limit`,
      );
    }

    const base = Math.max(0, Number(basePriceMajor) || 0);
    const kind = promo.discount_kind === 'FIXED' ? 'FIXED' : 'PERCENT';
    const pctRaw = promo.discount_percent !== null ? Number(promo.discount_percent) : null;
    const rawDiscount =
      kind === 'FIXED'
        ? Math.max(0, Math.round(Number(promo.discount_amount_minor ?? '0') / 100))
        : Math.round(((base * (pctRaw ?? 0)) / 100) * 100) / 100;
    const computedDiscountRupees = base > 0 ? Math.min(base, rawDiscount) : rawDiscount;
    const finalAmountRupees = Math.round(Math.max(0, base - computedDiscountRupees) * 100) / 100;
    const effectiveDiscountPercent =
      kind === 'PERCENT' && pctRaw !== null
        ? Math.round(pctRaw * 100) / 100
        : base > 0
          ? Math.round(((computedDiscountRupees / base) * 100) * 100) / 100
          : 0;

    return {
      promotionId: promo.id,
      code: promo.code,
      description: promo.description,
      discountKind: kind,
      discountAmountMinor: promo.discount_amount_minor,
      discountPercent: pctRaw,
      computedDiscountRupees,
      effectiveDiscountPercent,
      finalAmountRupees,
      currency: promo.currency?.trim() || 'INR',
      expiresAt: promo.expires_at,
    };
  } catch (err) {
    mapOverviewPgError(err, 'SUBSCRIPTIONS.OVERVIEW.PROMO_QUERY_FAILED');
  }
}
