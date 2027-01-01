// RESPONSIBILITY: Shared coupon lookup, tenant-date expiry, usage quota, and branch-applicability SQL checks.
// FLOW: ManagerFinanceCollectFeeReadRepository | ManagerFinanceCollectFeeRepository -> manager-finance-collect-fee-coupon.helper.ts -> PostgreSQL

import {
  ManagerFinanceCollectFeeForbiddenException,
  ManagerFinanceCollectFeeNotFoundException,
  ManagerFinanceCollectFeeValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-exceptions/manager-finance-collect-fee.exceptions.js';
import { computeCouponDiscountMinor } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-mappers/manager-finance-collect-fee.mapper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerCollectFeeCouponValidationDomain } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-domain/manager-finance-collect-fee.domain.js';
import type {
  ManagerCollectFeeActorContext,
  ManagerCollectFeeCouponRow,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-types/manager-finance-collect-fee.types.js';

function assertCouponUsable(
  coupon: ManagerCollectFeeCouponRow,
  branchId: string | null,
  branchName: string | null,
): void {
  if (coupon.status !== 'ACTIVE') {
    throw new ManagerFinanceCollectFeeValidationException(`Coupon "${coupon.code}" is ${coupon.status.toLowerCase()}`);
  }
  if (coupon.is_not_yet_valid) {
    throw new ManagerFinanceCollectFeeValidationException(`Coupon "${coupon.code}" is not valid until ${coupon.valid_from}`);
  }
  if (coupon.is_expired) {
    throw new ManagerFinanceCollectFeeValidationException(`Coupon "${coupon.code}" expired on ${coupon.valid_until}`);
  }
  if (Number(coupon.used_count) >= Number(coupon.max_uses)) {
    throw new ManagerFinanceCollectFeeValidationException(`Coupon "${coupon.code}" has reached its maximum usage limit`);
  }
  const appRaw = (coupon.branch_applicability ?? '').trim().toLowerCase();
  const isGlobal = !appRaw || appRaw === 'all' || appRaw === 'all branches';
  if (!isGlobal) {
    const targets = appRaw.split(',').map((s) => s.trim()).filter(Boolean);
    const idMatch = Boolean(branchId && targets.includes(branchId.trim().toLowerCase()));
    const nameMatch = Boolean(branchName && targets.includes(branchName.trim().toLowerCase()));
    if (!idMatch && !nameMatch) {
      throw new ManagerFinanceCollectFeeValidationException(
        `Coupon "${coupon.code}" is only valid for ${coupon.branch_applicability}`,
      );
    }
  }
}

/**
 * Validates a coupon against tenant date, branch scope, status, and usage cap with optional FOR UPDATE lock.
 */
export async function validateCouponQuery(
  manager: EntityManager,
  libraryId: string,
  input: { code: string; memberId?: string; branchId?: string; amountMinor?: number; businessDate: string },
  actor: ManagerCollectFeeActorContext,
  forUpdate = false,
): Promise<ManagerCollectFeeCouponValidationDomain> {
  const cleanCode = input.code.trim();
  if (!cleanCode) throw new ManagerFinanceCollectFeeValidationException('Coupon code is required');

  let resolvedBranchId = input.branchId ?? null;
  let memberCurrency: string | null = null;
  if (input.memberId) {
    const mRows = (await manager.query(
      `SELECT branch_id::text AS branch_id, UPPER(COALESCE(NULLIF(BTRIM(currency), ''), 'INR')) AS currency
         FROM public.admin_members WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, input.memberId],
    )) as Array<{ branch_id: string | null; currency?: string | null }>;
    if (!resolvedBranchId) resolvedBranchId = mRows[0]?.branch_id ?? null;
    memberCurrency = mRows[0]?.currency ?? null;
  }
  if (actor.actorBranchId && resolvedBranchId && resolvedBranchId !== actor.actorBranchId) {
    throw new ManagerFinanceCollectFeeForbiddenException('Cross-branch access denied');
  }

  let branchName: string | null = null;
  if (resolvedBranchId) {
    const bRows = (await manager.query(
      `SELECT name FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, resolvedBranchId],
    )) as Array<{ name: string | null }>;
    branchName = bRows[0]?.name ?? null;
  }

  const lock = forUpdate ? 'FOR UPDATE' : '';
  const rows = (await manager.query(
    `SELECT id::text AS id, code, discount_type::text AS discount_type, discount_value, currency,
            used_count, max_uses, valid_from::text AS valid_from, valid_until::text AS valid_until, branch_applicability,
            status::text AS status, (valid_until < $3::date) AS is_expired,
            (valid_from IS NOT NULL AND valid_from > $3::date) AS is_not_yet_valid
       FROM public.admin_coupons
      WHERE library_id = $1::uuid AND UPPER(BTRIM(code)) = UPPER(BTRIM($2)) AND deleted_at IS NULL
      LIMIT 1 ${lock}`,
    [libraryId, cleanCode, input.businessDate],
  )) as ManagerCollectFeeCouponRow[];
  const coupon = rows[0];
  if (!coupon) {
    throw new ManagerFinanceCollectFeeNotFoundException(`Coupon "${cleanCode.toUpperCase()}" was not found`);
  }

  assertCouponUsable(coupon, resolvedBranchId, branchName);
  const couponCurrency = (coupon.currency || 'INR').trim().toUpperCase();
  if (coupon.discount_type === 'FLAT' && memberCurrency && couponCurrency !== memberCurrency) {
    throw new ManagerFinanceCollectFeeValidationException(
      `Coupon "${coupon.code}" currency (${couponCurrency}) does not match member currency (${memberCurrency})`,
    );
  }
  const discountType = coupon.discount_type === 'PERCENT' ? 'PERCENT' : 'FLAT';
  const discountValue = Number(coupon.discount_value);
  if (!Number.isFinite(discountValue) || discountValue <= 0 || (discountType === 'PERCENT' && discountValue >= 100)) {
    throw new ManagerFinanceCollectFeeValidationException(
      `Coupon "${coupon.code}" has an invalid discount value`,
    );
  }
  const computedDiscount = computeCouponDiscountMinor(discountType, discountValue, input.amountMinor ?? 0, coupon.currency || 'INR');
  if (forUpdate && (input.amountMinor ?? 0) > 0 && computedDiscount <= 0) {
    throw new ManagerFinanceCollectFeeValidationException(
      `Coupon "${coupon.code}" provides zero discount for this payment`,
    );
  }
  return {
    couponId: coupon.id,
    code: coupon.code,
    discountType,
    discountValue,
    discountMinor: computedDiscount,
    currency: coupon.currency || 'INR',
    branchApplicability: coupon.branch_applicability,
    validUntil: coupon.valid_until,
  };
}
