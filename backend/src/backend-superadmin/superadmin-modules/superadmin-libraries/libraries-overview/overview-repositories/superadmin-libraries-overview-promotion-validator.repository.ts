// RESPONSIBILITY: Owner-local read-only promotion validation repository for libraries-overview onboarding (Strict WET, zero cross-submodule imports).
// FLOW: LibraryDirectoryQueryService -> SuperadminLibrariesOverviewPromotionValidatorRepository -> PostgreSQL (superadmin_saas_plans, superadmin_saas_promotions, superadmin_plans_promotion_redemptions)

import { BadRequestException, NotFoundException } from '@nestjs/common';

import { databaseName, invariant, uuid } from '@/core/database/database-policy.js';

import type { LibraryTx } from '@/core/tenant-registry/repositories/core-library-draft.repository.js';

export interface LibraryPromotionQuote {
  readonly promotionId: string;
  readonly code: string;
  readonly discountKind: 'PERCENT' | 'FIXED';
  readonly discountPercent: number | null;
  readonly discountAmountMinor: string | null;
  readonly baseAmountMinor: string;
  readonly computedDiscountMinor: string;
  readonly finalAmountMinor: string;
  readonly effectiveDiscountPercent: number;
  readonly currency: string;
}

interface PlanRow {
  readonly id: string;
  readonly currency: string;
  readonly monthly_minor: string;
  readonly half_yearly_minor: string | null;
  readonly yearly_minor: string | null;
}

interface PromoRow {
  readonly id: string;
  readonly code: string;
  readonly active: boolean;
  readonly discount_kind: string;
  readonly discount_amount_minor: string | null;
  readonly currency: string | null;
  readonly discount_percent: string | null;
  readonly max_uses: number | null;
  readonly applicable_plan_ids: string[] | null;
  readonly is_expired: boolean;
  readonly redemption_count: number;
}

export class SuperadminLibrariesOverviewPromotionValidatorRepository {
  constructor(private readonly masterDatabase: string) {
    invariant(databaseName(masterDatabase), 'LIBRARY.PROMO.DATABASE_INVALID');
  }

  async validateForPlan(
    tx: LibraryTx,
    codeRaw: string,
    planId: string,
    billingCycle: 'MONTHLY' | 'HALF_YEARLY' | 'YEARLY',
  ): Promise<Readonly<LibraryPromotionQuote>> {
    const cleanCode = codeRaw.trim().toUpperCase();
    if (!cleanCode || !/^[A-Z0-9][A-Z0-9_-]{0,31}$/.test(cleanCode) || !uuid(planId)) {
      throw new BadRequestException('VALIDATION.DTO.FAILED');
    }

    const planRows = (await tx.query(
      `SELECT id::text AS id, currency, monthly_minor::text AS monthly_minor,
              half_yearly_minor::text AS half_yearly_minor, yearly_minor::text AS yearly_minor
       FROM public.superadmin_saas_plans
       WHERE id = $1::uuid AND deleted_at IS NULL AND active = TRUE AND current_database() = $2 LIMIT 1`,
      [planId, this.masterDatabase],
    )) as PlanRow[];
    const plan = planRows[0];
    if (!plan) throw new NotFoundException('LIBRARY.PLAN.NOT_FOUND');

    const baseMinorStr =
      billingCycle === 'YEARLY'
        ? (plan.yearly_minor ?? String(BigInt(plan.monthly_minor) * 12n))
        : billingCycle === 'HALF_YEARLY'
          ? (plan.half_yearly_minor ?? String(BigInt(plan.monthly_minor) * 6n))
          : plan.monthly_minor;
    const baseMinor = BigInt(baseMinorStr);

    const promoRows = (await tx.query(
      `SELECT p.id::text AS id, p.code, p.active, p.discount_kind,
              p.discount_amount_minor::text AS discount_amount_minor, p.currency,
              p.discount_percent::text AS discount_percent, p.max_uses, p.applicable_plan_ids,
              (p.expires_at IS NOT NULL AND p.expires_at <= NOW()) AS is_expired,
              (SELECT COUNT(*)::int FROM public.superadmin_plans_promotion_redemptions r WHERE r.promotion_id = p.id) AS redemption_count
       FROM public.superadmin_saas_promotions p
       WHERE UPPER(BTRIM(p.code)) = $1 AND p.deleted_at IS NULL AND current_database() = $2 LIMIT 1`,
      [cleanCode, this.masterDatabase],
    )) as PromoRow[];
    const promo = promoRows[0];
    if (!promo) throw new NotFoundException('LIBRARY.PROMO.NOT_FOUND');
    if (!promo.active) throw new BadRequestException('LIBRARY.PROMO.INACTIVE');
    if (promo.is_expired) throw new BadRequestException('LIBRARY.PROMO.EXPIRED');
    if (promo.max_uses !== null && Number(promo.redemption_count) >= Number(promo.max_uses)) {
      throw new BadRequestException('LIBRARY.PROMO.EXHAUSTED');
    }
    const targeted = Array.isArray(promo.applicable_plan_ids) ? promo.applicable_plan_ids.map((id) => id.toLowerCase()) : [];
    if (targeted.length > 0 && !targeted.includes(plan.id.toLowerCase())) {
      throw new BadRequestException('LIBRARY.PROMO.PLAN_INELIGIBLE');
    }

    const kind: 'PERCENT' | 'FIXED' = promo.discount_kind === 'FIXED' ? 'FIXED' : 'PERCENT';
    const pctNum = promo.discount_percent !== null ? Number(promo.discount_percent) : null;
    const discountMinor =
      kind === 'PERCENT'
        ? (baseMinor * BigInt(Math.round(Math.min(100, Math.max(0, pctNum ?? 0)) * 10000))) / 1_000_000n
        : BigInt(promo.discount_amount_minor ?? '0') > baseMinor
          ? baseMinor
          : BigInt(promo.discount_amount_minor ?? '0');
    const finalMinor = baseMinor > discountMinor ? baseMinor - discountMinor : 0n;
    const effectiveDiscountPercent =
      kind === 'PERCENT' && pctNum !== null
        ? Math.round(pctNum * 100) / 100
        : baseMinor > 0n
          ? Math.round((Number(discountMinor) / Number(baseMinor)) * 10000) / 100
          : 0;

    return Object.freeze({
      promotionId: promo.id,
      code: promo.code,
      discountKind: kind,
      discountPercent: pctNum,
      discountAmountMinor: promo.discount_amount_minor,
      baseAmountMinor: baseMinor.toString(),
      computedDiscountMinor: discountMinor.toString(),
      finalAmountMinor: finalMinor.toString(),
      effectiveDiscountPercent,
      currency: String(plan.currency ?? promo.currency ?? 'INR').trim().toUpperCase(),
    });
  }
}
