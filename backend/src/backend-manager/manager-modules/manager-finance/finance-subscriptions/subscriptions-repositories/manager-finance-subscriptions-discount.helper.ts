// RESPONSIBILITY: Server-side renewal discount authorization via admin_coupons validation or bounded manual ceiling.
// FLOW: ManagerFinanceSubscriptionsRepository -> manager-finance-subscriptions-discount.helper.ts -> PostgreSQL

import {
  ManagerFinanceSubscriptionsNotFoundException,
  ManagerFinanceSubscriptionsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-exceptions/manager-finance-subscriptions.exceptions.js';

import type { EntityManager } from 'typeorm';

// Matches UI multi-month tiers (5%/10%/15%) and preserves legitimate manual manager adjustment headroom (<=20%) without coupon.
const MAX_UNBACKED_DISCOUNT_PERCENT = 20n;

interface SubscriptionCouponRow {
  readonly id: string;
  readonly code: string;
  readonly discount_type: 'FLAT' | 'PERCENT';
  readonly discount_value: number | string;
  readonly currency: string;
  readonly used_count: number | string;
  readonly max_uses: number | string;
  readonly valid_from?: string | null;
  readonly valid_until: string;
  readonly branch_applicability: string | null;
  readonly status: string;
  readonly is_expired: boolean;
  readonly is_not_yet_valid?: boolean;
}

function currencyMinorFactor(currency: string): bigint {
  const code = /^[A-Z]{3}$/.test(currency.toUpperCase()) ? currency.toUpperCase() : 'INR';
  try {
    const digits = new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2;
    return 10n ** BigInt(digits);
  } catch {
    return 100n;
  }
}

function computeCouponAmountBig(
  discountType: 'FLAT' | 'PERCENT',
  discountValue: number,
  grossBig: bigint,
  currency: string,
): bigint {
  if (!Number.isFinite(discountValue) || discountValue <= 0 || grossBig <= 0n) return 0n;
  const str = discountValue.toFixed(6).replace(/0+$/, '').replace(/\.$/, '');
  const dot = str.indexOf('.');
  const numerator = dot < 0 ? BigInt(str) : BigInt(str.replace('.', ''));
  const denominator = dot < 0 ? 1n : 10n ** BigInt(str.length - dot - 1);
  const raw = discountType === 'FLAT'
    ? (numerator * currencyMinorFactor(currency) + denominator / 2n) / denominator
    : (grossBig * numerator + (denominator * 100n) / 2n) / (denominator * 100n);
  return raw > grossBig ? grossBig : raw;
}

/**
 * Authorizes renewal discount server-side:
 * - When couponCode is provided, validates against public.admin_coupons (FOR UPDATE), enforces expiry/quota/branch/currency, and consumes usage.
 * - Without couponCode, rejects unbacked discounts above the 20% ceiling with 400 BadRequest.
 */
export async function resolveAuthorizedRenewalDiscountBig(
  manager: EntityManager,
  params: {
    readonly libraryId: string;
    readonly branchId: string;
    readonly businessDate: string;
    readonly currency: string;
    readonly grossBig: bigint;
    readonly requestedDiscountBig: bigint;
    readonly couponCode?: string | null;
  },
): Promise<{ discountBig: bigint; couponId: string | null; couponCode: string | null }> {
  if (params.requestedDiscountBig < 0n || params.requestedDiscountBig > params.grossBig) {
    throw new ManagerFinanceSubscriptionsValidationException('Discount cannot exceed server plan price');
  }

  const cleanCode = params.couponCode?.trim() ?? '';
  if (!cleanCode) {
    const maxUnbackedBig = (params.grossBig * MAX_UNBACKED_DISCOUNT_PERCENT) / 100n;
    if (params.requestedDiscountBig > maxUnbackedBig) {
      throw new ManagerFinanceSubscriptionsValidationException(
        'Discount exceeding 20% requires a valid coupon code',
      );
    }
    return { discountBig: params.requestedDiscountBig, couponId: null, couponCode: null };
  }

  const rows = (await manager.query(
    `SELECT id::text AS id, code, discount_type::text AS discount_type, discount_value, currency,
            used_count, max_uses, valid_from::text AS valid_from, valid_until::text AS valid_until, branch_applicability,
            status::text AS status, (valid_until < $3::date) AS is_expired,
            (valid_from IS NOT NULL AND valid_from > $3::date) AS is_not_yet_valid
       FROM public.admin_coupons
      WHERE library_id = $1::uuid AND UPPER(BTRIM(code)) = UPPER(BTRIM($2)) AND deleted_at IS NULL
      LIMIT 1 FOR UPDATE`,
    [params.libraryId, cleanCode, params.businessDate],
  )) as SubscriptionCouponRow[];
  const coupon = rows[0];
  if (!coupon) {
    throw new ManagerFinanceSubscriptionsNotFoundException(`Coupon "${cleanCode.toUpperCase()}" was not found`);
  }
  if (coupon.status !== 'ACTIVE') {
    throw new ManagerFinanceSubscriptionsValidationException(`Coupon "${coupon.code}" is ${coupon.status.toLowerCase()}`);
  }
  if (coupon.is_not_yet_valid) {
    throw new ManagerFinanceSubscriptionsValidationException(`Coupon "${coupon.code}" is not valid until ${coupon.valid_from}`);
  }
  if (coupon.is_expired) {
    throw new ManagerFinanceSubscriptionsValidationException(`Coupon "${coupon.code}" expired on ${coupon.valid_until}`);
  }
  if (Number(coupon.used_count) >= Number(coupon.max_uses)) {
    throw new ManagerFinanceSubscriptionsValidationException(`Coupon "${coupon.code}" has reached its maximum usage limit`);
  }
  const appRaw = (coupon.branch_applicability ?? '').trim().toLowerCase();
  if (appRaw && appRaw !== 'all' && appRaw !== 'all branches') {
    const bRows = (await manager.query(
      `SELECT name FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [params.libraryId, params.branchId],
    )) as Array<{ name?: string | null }>;
    const bName = (bRows[0]?.name ?? '').trim().toLowerCase();
    const targets = appRaw.split(',').map((s) => s.trim()).filter(Boolean);
    if (!targets.includes(params.branchId.trim().toLowerCase()) && !(bName && targets.includes(bName))) {
      throw new ManagerFinanceSubscriptionsValidationException(`Coupon "${coupon.code}" is not valid for this branch`);
    }
  }
  if (coupon.discount_type === 'FLAT' && coupon.currency && coupon.currency.toUpperCase() !== params.currency.toUpperCase()) {
    throw new ManagerFinanceSubscriptionsValidationException(`Coupon currency (${coupon.currency}) does not match subscription currency (${params.currency})`);
  }

  const authoritativeBig = computeCouponAmountBig(
    coupon.discount_type === 'PERCENT' ? 'PERCENT' : 'FLAT',
    Number(coupon.discount_value),
    params.grossBig,
    coupon.currency || params.currency,
  );
  if (params.requestedDiscountBig > authoritativeBig) {
    throw new ManagerFinanceSubscriptionsValidationException('Requested discount exceeds validated coupon value');
  }

  await manager.query(
    `UPDATE public.admin_coupons SET used_count = used_count + 1, revision = revision + 1, updated_at = NOW()
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
    [params.libraryId, coupon.id],
  );
  return { discountBig: authoritativeBig, couponId: coupon.id, couponCode: coupon.code };
}
