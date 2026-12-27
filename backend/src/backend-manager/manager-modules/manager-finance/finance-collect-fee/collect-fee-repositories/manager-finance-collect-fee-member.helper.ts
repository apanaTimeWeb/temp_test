// RESPONSIBILITY: Transactional helper for member row locking, coupon consumption, and open promise fulfillment.
// FLOW: ManagerFinanceCollectFeeRepository -> manager-finance-collect-fee-member.helper.ts -> PostgreSQL

import {
  ManagerFinanceCollectFeeForbiddenException,
  ManagerFinanceCollectFeeNotFoundException,
  ManagerFinanceCollectFeeValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-exceptions/manager-finance-collect-fee.exceptions.js';
import { ManagerFinanceCollectFeeReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee-read.repository.js';
import {
  fulfillLinkedPromiseAndTrustTx,
  upsertPartialPaymentPromiseTx,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee-settlement.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerCollectFeeCouponValidationDomain } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-domain/manager-finance-collect-fee.domain.js';
import type {
  ManagerCollectFeeActorContext,
  ManagerCollectFeeLockedMemberRow,
  ManagerCollectFeeWriteInput,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-types/manager-finance-collect-fee.types.js';

export async function lockCollectFeeMemberTx(
  manager: EntityManager,
  libraryId: string,
  memberId: string,
  actor: ManagerCollectFeeActorContext,
): Promise<ManagerCollectFeeLockedMemberRow> {
  const rows = (await manager.query(
    `SELECT id, branch_id, plan_id, shift_id, locker_id, expiry_date::text AS expiry_date, status::text AS status, phone,
            COALESCE(due_fee_minor, 0)::bigint::text AS due_fee_minor_text,
            COALESCE(total_paid_minor, 0)::bigint::text AS total_paid_minor_text, currency, revision
       FROM public.admin_members WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
    [libraryId, memberId],
  )) as ManagerCollectFeeLockedMemberRow[];
  const member = rows[0];
  if (!member) throw new ManagerFinanceCollectFeeNotFoundException('Member not found');
  if (actor.actorBranchId && member.branch_id !== actor.actorBranchId) {
    throw new ManagerFinanceCollectFeeForbiddenException('Cross-branch access denied');
  }
  let planName: string | null = null;
  let planPriceMinorText: string | null = null;
  let planDurationDays: number | null = null;
  let shiftName: string | null = null;
  if (member.plan_id) {
    const pRows = (await manager.query(
      `SELECT name, COALESCE(price_minor, 0)::bigint::text AS price_minor_text, COALESCE(duration_days, 30)::int AS duration_days
         FROM public.admin_membership_plans WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, member.plan_id],
    )) as Array<{ name: string; price_minor_text?: string | null; duration_days?: number | null }>;
    planName = pRows[0]?.name ?? null;
    planPriceMinorText = pRows[0]?.price_minor_text ?? null;
    planDurationDays = pRows[0]?.duration_days ?? null;
  }
  if (member.shift_id) {
    const sRows = (await manager.query(
      `SELECT name FROM public.admin_shifts WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, member.branch_id, member.shift_id],
    )) as Array<{ name: string }>;
    shiftName = sRows[0]?.name ?? null;
  }
  return { ...member, plan_name: planName, plan_price_minor_text: planPriceMinorText, plan_duration_days: planDurationDays, shift_name: shiftName };
}

export async function applyCollectFeeCouponTx(
  readRepo: ManagerFinanceCollectFeeReadRepository,
  manager: EntityManager,
  libraryId: string,
  member: ManagerCollectFeeLockedMemberRow,
  input: ManagerCollectFeeWriteInput,
  actor: ManagerCollectFeeActorContext,
): Promise<ManagerCollectFeeCouponValidationDomain | null> {
  if (!input.couponId && !input.couponCode) return null;
  let code = input.couponCode ?? '';
  if (!code && input.couponId) {
    const cRows = (await manager.query(
      `SELECT code FROM public.admin_coupons WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1 FOR UPDATE`,
      [libraryId, input.couponId],
    )) as Array<{ code: string }>;
    if (!cRows[0]) throw new ManagerFinanceCollectFeeNotFoundException('Selected coupon was not found');
    code = cRows[0].code;
  }
  const validated = await readRepo.validateCoupon(
    manager,
    libraryId,
    { code, memberId: member.id, branchId: member.branch_id, amountMinor: input.amountMinor, businessDate: input.businessDate },
    actor,
    true,
  );
  if (input.couponId && validated.couponId.toLowerCase() !== input.couponId.toLowerCase()) {
    throw new ManagerFinanceCollectFeeValidationException('Coupon ID does not match the provided coupon code');
  }
  if (validated.discountType === 'FLAT' && member.currency && validated.currency && validated.currency.toUpperCase() !== member.currency.toUpperCase()) {
    throw new ManagerFinanceCollectFeeValidationException(`Coupon currency (${validated.currency}) does not match member currency (${member.currency})`);
  }
  await manager.query(
    `UPDATE public.admin_coupons SET used_count = used_count + 1, revision = revision + 1, updated_at = NOW()
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
    [libraryId, validated.couponId],
  );
  return validated;
}

export async function syncCollectFeePromisesTx(
  manager: EntityManager,
  p: {
    readonly libraryId: string;
    readonly branchId: string;
    readonly memberId: string;
    readonly businessDate: string;
    readonly receiptNumber: string;
    readonly currency: string;
    readonly promiseId?: string;
    readonly promisedDate?: string;
    readonly amountBig: bigint;
    readonly couponCreditBig: bigint;
    readonly collectedTotalBig: bigint;
    readonly nextDueBig: bigint;
  },
): Promise<string | null> {
  if (p.promiseId) {
    await fulfillLinkedPromiseAndTrustTx(manager, p.libraryId, p.branchId, p.memberId, p.promiseId, p.businessDate, p.collectedTotalBig);
  } else if (p.amountBig > 0n && !(p.promisedDate && p.nextDueBig > 0n)) {
    const openPromises = (await manager.query(
      `SELECT id::text AS id, COALESCE(promised_amount_minor, 0)::bigint::text AS promised_amount_minor
         FROM public.manager_payment_promises
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
          AND status::text IN ('PENDING', 'OVERDUE') AND deleted_at IS NULL
        ORDER BY expected_date ASC, created_at ASC, id ASC
        FOR UPDATE`,
      [p.libraryId, p.branchId, p.memberId],
    )) as Array<{ id: string; promised_amount_minor?: string }>;
    let remainingCreditBig = p.amountBig + p.couponCreditBig;
    for (const ptp of openPromises) {
      const ptpAmtBig = BigInt(ptp.promised_amount_minor || '0');
      const shouldFulfill =
        p.nextDueBig === 0n
        || (ptpAmtBig > 0n && remainingCreditBig >= ptpAmtBig)
        || (ptpAmtBig === 0n && remainingCreditBig > 0n);
      if (!shouldFulfill) break;
      const effectiveCover = p.nextDueBig === 0n && ptpAmtBig > remainingCreditBig ? ptpAmtBig : remainingCreditBig;
      await fulfillLinkedPromiseAndTrustTx(manager, p.libraryId, p.branchId, p.memberId, ptp.id, p.businessDate, effectiveCover);
      remainingCreditBig = remainingCreditBig > ptpAmtBig ? remainingCreditBig - ptpAmtBig : 0n;
    }
  }
  return p.promisedDate && p.nextDueBig > 0n
    ? upsertPartialPaymentPromiseTx(manager, {
        libraryId: p.libraryId,
        branchId: p.branchId,
        memberId: p.memberId,
        remainingDueBig: p.nextDueBig,
        currency: p.currency,
        expectedDate: p.promisedDate,
        receiptNumber: p.receiptNumber,
      })
    : null;
}
