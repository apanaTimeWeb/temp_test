// RESPONSIBILITY: Local WET coupon validation & redemption helper for renewals (zero cross-submodule imports).
// FLOW: ManagerFinanceRenewalsRepository -> manager-finance-renewals-coupon.helper.ts -> PostgreSQL

import {
  ManagerFinanceRenewalsNotFoundException,
  ManagerFinanceRenewalsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-exceptions/manager-finance-renewals.exceptions.js';

import type { EntityManager } from 'typeorm';

interface RenewalCouponRow {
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

function minorFactorForCurrency(currency: string): bigint {
  const code = /^[A-Z]{3}$/.test(currency.toUpperCase()) ? currency.toUpperCase() : 'INR';
  try {
    const digits = new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2;
    return 10n ** BigInt(digits);
  } catch {
    return 100n;
  }
}

function computeRenewalCouponAmountBig(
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
    ? (numerator * minorFactorForCurrency(currency) + denominator / 2n) / denominator
    : (grossBig * numerator + (denominator * 100n) / 2n) / (denominator * 100n);
  return raw > grossBig ? grossBig : raw;
}

/**
 * Validates and atomically consumes a promo coupon during renewal (FOR UPDATE).
 * When couponCode is omitted, returns the requested discount unchanged to preserve existing flows.
 */
export async function validateAndConsumeRenewalCouponTx(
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
): Promise<{ couponId: string | null; couponCode: string | null; discountBig: bigint }> {
  const cleanCode = params.couponCode?.trim() ?? '';
  if (!cleanCode) {
    return { couponId: null, couponCode: null, discountBig: params.requestedDiscountBig };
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
  )) as RenewalCouponRow[];
  const coupon = rows[0];
  if (!coupon) {
    throw new ManagerFinanceRenewalsNotFoundException(`Coupon "${cleanCode.toUpperCase()}" was not found`);
  }
  if (coupon.status !== 'ACTIVE') {
    throw new ManagerFinanceRenewalsValidationException(`Coupon "${coupon.code}" is ${coupon.status.toLowerCase()}`);
  }
  if (coupon.is_not_yet_valid) {
    throw new ManagerFinanceRenewalsValidationException(`Coupon "${coupon.code}" is not valid until ${coupon.valid_from}`);
  }
  if (coupon.is_expired) {
    throw new ManagerFinanceRenewalsValidationException(`Coupon "${coupon.code}" expired on ${coupon.valid_until}`);
  }
  if (Number(coupon.used_count) >= Number(coupon.max_uses)) {
    throw new ManagerFinanceRenewalsValidationException(`Coupon "${coupon.code}" has reached its maximum usage limit`);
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
      throw new ManagerFinanceRenewalsValidationException(`Coupon "${coupon.code}" is not valid for this branch`);
    }
  }
  if (coupon.discount_type === 'FLAT' && coupon.currency && coupon.currency.toUpperCase() !== params.currency.toUpperCase()) {
    throw new ManagerFinanceRenewalsValidationException(`Coupon currency (${coupon.currency}) does not match renewal currency (${params.currency})`);
  }

  if (coupon.discount_type === 'PERCENT' && Number(coupon.discount_value) >= 100) {
    throw new ManagerFinanceRenewalsValidationException(`Coupon "${coupon.code}" has an invalid discount percentage (>= 100%)`);
  }
  const authoritativeBig = computeRenewalCouponAmountBig(
    coupon.discount_type === 'PERCENT' ? 'PERCENT' : 'FLAT',
    Number(coupon.discount_value),
    params.grossBig,
    coupon.currency || params.currency,
  );
  if (authoritativeBig <= 0n) {
    throw new ManagerFinanceRenewalsValidationException(`Coupon "${coupon.code}" provides zero discount for this renewal`);
  }
  if (params.requestedDiscountBig > authoritativeBig) {
    throw new ManagerFinanceRenewalsValidationException('Requested discount exceeds validated coupon value');
  }

  const updRaw = await manager.query(
    `UPDATE public.admin_coupons SET used_count = used_count + 1, revision = revision + 1, updated_at = NOW()
      WHERE library_id = $1::uuid AND id = $2::uuid
        AND (max_uses IS NULL OR max_uses <= 0 OR used_count < max_uses)
        AND deleted_at IS NULL
      RETURNING id::text AS id`,
    [params.libraryId, coupon.id],
  );
  const updRows = Array.isArray(updRaw) && Array.isArray(updRaw[0]) ? updRaw[0] : updRaw;
  if (!Array.isArray(updRows) || updRows.length === 0) {
    throw new ManagerFinanceRenewalsValidationException(`Coupon "${coupon.code}" has reached its usage limit`);
  }
  return { couponId: coupon.id, couponCode: coupon.code, discountBig: authoritativeBig };
}
