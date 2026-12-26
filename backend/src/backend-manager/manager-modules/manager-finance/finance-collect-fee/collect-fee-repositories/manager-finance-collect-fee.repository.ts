// RESPONSIBILITY: Transactional SQL write repository for manager fee collection, coupon consumption, and balance updates.
// FLOW: ManagerFinanceCollectFeeService -> ManagerFinanceCollectFeeRepository -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  ManagerFinanceCollectFeeForbiddenException,
  ManagerFinanceCollectFeeNotFoundException,
  ManagerFinanceCollectFeeValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-exceptions/manager-finance-collect-fee.exceptions.js';
import {
  bigIntMinorToSafeNumber,
  computeCouponCreditMinor,
  parseSafeMinorBigInt,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-mappers/manager-finance-collect-fee.mapper.js';
import { recordPaymentAuditAndOutbox } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee-audit.helper.js';
import { ManagerFinanceCollectFeeReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee-read.repository.js';
import {
  fulfillLinkedPromiseAndTrustTx,
  isMemberPhoneBlacklistedTx,
  postPaymentRevenueJournalTx,
  settleOpenFinesFifoTx,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee-settlement.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerCollectFeeCouponValidationDomain,
  ManagerCollectFeeReceiptDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-domain/manager-finance-collect-fee.domain.js';
import type {
  ManagerCollectFeeActorContext,
  ManagerCollectFeeLockedMemberRow,
  ManagerCollectFeeWriteInput,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-types/manager-finance-collect-fee.types.js';

@Injectable()
export class ManagerFinanceCollectFeeRepository {
  constructor(private readonly readRepo: ManagerFinanceCollectFeeReadRepository) {}

  /** Collects fee atomically with FOR UPDATE locks, BigInt math, split revenue/fine journals, blacklist check, audit, and outbox. */
  async collectFee(
    manager: EntityManager,
    libraryId: string,
    input: ManagerCollectFeeWriteInput,
    actor: ManagerCollectFeeActorContext,
  ): Promise<ManagerCollectFeeReceiptDomain> {
    const member = await this.lockMember(manager, libraryId, input.memberId, actor);
    const coupon = await this.applyCouponIfPresent(manager, libraryId, member, input, actor);
    const paymentId = randomUUID();
    const receiptNumber = `RCP-${input.businessDate.replaceAll('-', '')}-${randomBytes(3).toString('hex').toUpperCase()}`;
    const currency = member.currency || 'INR';
    const amountBig = BigInt(input.amountMinor);
    const lateFeeBig = BigInt(input.lateFeeMinor);
    const collectedTotalBig = amountBig + lateFeeBig;
    const prevDueBig = parseSafeMinorBigInt(member.due_fee_minor_text, 'due_fee_minor');
    const prevPaidBig = parseSafeMinorBigInt(member.total_paid_minor_text, 'total_paid_minor');
    const rawCouponCreditBig = coupon ? computeCouponCreditMinor(coupon.discountType, coupon.discountValue, input.amountMinor, currency) : 0n;
    // Cap coupon credit against existing due_fee_minor so zero-due payments never debit bogus expense/AR entries.
    const couponCreditBig = rawCouponCreditBig > prevDueBig ? prevDueBig : rawCouponCreditBig;
    const nextDueBig = prevDueBig > amountBig + couponCreditBig ? prevDueBig - (amountBig + couponCreditBig) : 0n;
    const nextFeeStatus = nextDueBig === 0n ? 'PAID' : 'DUE';

    const cycleTags = [
      input.billingMonth ? `Cycle:${input.billingMonth}` : null,
      input.monthsToRenew && input.monthsToRenew > 1 ? `Months:${input.monthsToRenew}` : null,
      input.compositeItems?.length ? `Items:${input.compositeItems.map((i) => `${i.label}=${i.amountMinor}`).join(';')}` : null,
    ].filter(Boolean);
    const enrichedRemark = (cycleTags.length > 0 ? `${input.remark} | ${cycleTags.join(' | ')}` : input.remark).slice(0, 255);
    await manager.query(
      `INSERT INTO public.admin_payments (id, library_id, branch_id, receipt_number, member_id, coupon_id, payment_date, amount_minor, late_fee_minor, currency, mode, txn_id, received_by, status, remark)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::uuid, $7::date, $8::bigint, $9::bigint, $10, $11::public.admin_payments_mode_enum, $12, $13, 'PAID'::public.admin_payments_status_enum, $14)`,
      [paymentId, libraryId, member.branch_id, receiptNumber, member.id, coupon?.couponId ?? null, input.businessDate, amountBig.toString(), lateFeeBig.toString(), currency, input.mode, input.txnId ?? null, input.receivedBy, enrichedRemark],
    );

    await postPaymentRevenueJournalTx(
      manager,
      { libraryId, branchId: member.branch_id, paymentId, businessDate: input.businessDate, mode: input.mode, amountBig, lateFeeBig, currency },
      randomUUID(),
      randomUUID,
    );
    if (couponCreditBig > 0n) {
      await manager.query(
        `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES ($1::uuid, $2::uuid, $7::uuid, 'PAYMENT_DISCOUNT', $8::uuid, $9::date, $3::uuid, 'COUPON_DISCOUNT_EXPENSE', 'DEBIT', $4::bigint, $5),
                ($6::uuid, $2::uuid, $7::uuid, 'PAYMENT_DISCOUNT', $8::uuid, $9::date, $3::uuid, 'ACCOUNTS_RECEIVABLE', 'CREDIT', $4::bigint, $5)`,
        [randomUUID(), libraryId, randomUUID(), couponCreditBig.toString(), currency, randomUUID(), member.branch_id, paymentId, input.businessDate],
      );
    }

    const isBlacklisted =
      nextDueBig === 0n && prevDueBig > 0n && String(member.status ?? '').toUpperCase() === 'SUSPENDED'
        ? await isMemberPhoneBlacklistedTx(manager, libraryId, member.branch_id, member.phone)
        : false;
    const allowAutoReactivate = nextDueBig === 0n && prevDueBig > 0n && !isBlacklisted;

    await manager.query(
      `UPDATE public.admin_members
          SET total_paid_minor = COALESCE(total_paid_minor, 0) + $3::bigint,
              due_fee_minor = $4::bigint, fee_status = $5::public.admin_members_fee_status_enum,
              status = (CASE WHEN $7::boolean AND status::text = 'SUSPENDED' THEN 'ACTIVE' ELSE status::text END)::public.admin_members_status_enum,
              consecutive_absent_days = CASE WHEN $7::boolean AND status::text = 'SUSPENDED' THEN 0 ELSE consecutive_absent_days END,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $6::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, member.id, collectedTotalBig.toString(), nextDueBig.toString(), nextFeeStatus, member.branch_id, allowAutoReactivate],
    );
    await settleOpenFinesFifoTx(manager, libraryId, member.branch_id, member.id, paymentId, lateFeeBig);
    if (input.promiseId) {
      await fulfillLinkedPromiseAndTrustTx(manager, libraryId, member.branch_id, member.id, input.promiseId, input.businessDate, collectedTotalBig);
    }
    await manager.query(
      `UPDATE public.manager_member_subscriptions
          SET paid_amount_minor = paid_amount_minor + $4::bigint,
              discount_minor = discount_minor + $5::bigint,
              due_amount_minor = GREATEST(0, due_amount_minor - ($4::bigint + $5::bigint)),
              updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid
          AND id = (
            SELECT id FROM public.manager_member_subscriptions
             WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
               AND status = 'ACTIVE'::public.manager_member_subscriptions_status_enum AND deleted_at IS NULL
             ORDER BY created_at DESC, id DESC LIMIT 1
          )`,
      [libraryId, member.branch_id, member.id, amountBig.toString(), couponCreditBig.toString()],
    );

    const remainingDueMinor = bigIntMinorToSafeNumber(nextDueBig, 'remainingDueMinor');
    const discountMinor = bigIntMinorToSafeNumber(couponCreditBig, 'discountMinor');
    const snapshot = {
      paymentId, receiptNumber, amountMinor: input.amountMinor, lateFeeMinor: input.lateFeeMinor,
      discountMinor, couponCode: coupon?.code ?? null, mode: input.mode, remainingDueMinor, feeStatus: nextFeeStatus,
      ...(input.billingMonth ? { billingMonth: input.billingMonth } : {}),
      ...(input.monthsToRenew ? { monthsToRenew: input.monthsToRenew } : {}),
      ...(input.compositeItems?.length ? { compositeItems: input.compositeItems } : {}),
    };
    await recordPaymentAuditAndOutbox(manager, {
      actor, libraryId, paymentId, memberId: member.id,
      detail: `Collected ${input.mode} fee receipt ${receiptNumber}`,
      oldValue: {
        dueFeeMinor: bigIntMinorToSafeNumber(prevDueBig, 'dueFeeMinor'),
        totalPaidMinor: bigIntMinorToSafeNumber(prevPaidBig, 'totalPaidMinor'),
      },
      newValue: snapshot,
      payload: { ...snapshot, branchId: member.branch_id, paymentDate: input.businessDate, currency },
    });
    return {
      paymentId, receiptNumber, memberId: member.id, amountMinor: input.amountMinor, lateFeeMinor: input.lateFeeMinor,
      ...(coupon ? { discountMinor, couponCode: coupon.code } : {}),
      currency, mode: input.mode, paymentDate: input.businessDate, remainingDueMinor, feeStatus: nextFeeStatus,
    };
  }

  private async lockMember(manager: EntityManager, libraryId: string, memberId: string, actor: ManagerCollectFeeActorContext): Promise<ManagerCollectFeeLockedMemberRow> {
    const rows = (await manager.query(
      `SELECT id, branch_id, status::text AS status, phone, COALESCE(due_fee_minor, 0)::bigint::text AS due_fee_minor_text,
              COALESCE(total_paid_minor, 0)::bigint::text AS total_paid_minor_text, currency, revision
         FROM public.admin_members WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, memberId],
    )) as ManagerCollectFeeLockedMemberRow[];
    const member = rows[0];
    if (!member) throw new ManagerFinanceCollectFeeNotFoundException('Member not found');
    if (actor.actorBranchId && member.branch_id !== actor.actorBranchId) throw new ManagerFinanceCollectFeeForbiddenException('Cross-branch access denied');
    return member;
  }

  private async applyCouponIfPresent(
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
    const validated = await this.readRepo.validateCoupon(manager, libraryId, { code, memberId: member.id, branchId: member.branch_id, amountMinor: input.amountMinor, businessDate: input.businessDate }, actor, true);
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
}
