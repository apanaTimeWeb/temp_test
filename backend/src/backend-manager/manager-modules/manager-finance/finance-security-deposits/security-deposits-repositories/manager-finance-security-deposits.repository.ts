// RESPONSIBILITY: Transactional SQL write repository for security deposit deductions and refunds.
// FLOW: ManagerFinanceSecurityDepositsService -> ManagerFinanceSecurityDepositsRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';

import { MANAGER_SECURITY_DEPOSITS_EVENTS } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-constants/manager-finance-security-deposits.constants.js';
import {
  ManagerFinanceSecurityDepositsConflictException,
  ManagerFinanceSecurityDepositsForbiddenException,
  ManagerFinanceSecurityDepositsNotFoundException,
  ManagerFinanceSecurityDepositsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-exceptions/manager-finance-security-deposits.exceptions.js';
import {
  depositMinorToSafeNumber,
  parseSafeDepositMinor,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-mappers/manager-finance-security-deposits.mapper.js';
import { recordDepositAuditAndOutbox } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-repositories/manager-finance-security-deposits-audit.helper.js';
import {
  assertNoActiveAdminRefund,
  postDepositDeductionLedger,
  postDepositRefundLedger,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-repositories/manager-finance-security-deposits-ledger.helper.js';
import { ManagerFinanceSecurityDepositsReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-repositories/manager-finance-security-deposits-read.repository.js';

import type { EntityManager } from 'typeorm';
import type { ManagerFinanceSecurityDepositDomain } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-domain/manager-finance-security-deposits.domain.js';
import type {
  ManagerDepositActorContext,
  ManagerDepositDeductInput,
  ManagerDepositLockedRow,
  ManagerDepositRefundInput,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-types/manager-finance-security-deposits.types.js';

@Injectable()
export class ManagerFinanceSecurityDepositsRepository {
  constructor(private readonly readRepo: ManagerFinanceSecurityDepositsReadRepository) {}

  /** Records a deposit deduction atomically with active-refund guard, balanced ledger, revision bump, and audit/outbox. */
  async deductDeposit(
    manager: EntityManager,
    libraryId: string,
    id: string,
    input: ManagerDepositDeductInput,
    actor: ManagerDepositActorContext,
  ): Promise<ManagerFinanceSecurityDepositDomain> {
    const dep = await this.lockOpenDeposit(manager, libraryId, id, actor);
    await assertNoActiveAdminRefund(manager, libraryId, id);
    const depositBig = parseSafeDepositMinor(dep.deposit_amount_minor_text, 'deposit_amount_minor');
    const prevDeductBig = parseSafeDepositMinor(dep.deduction_amount_minor_text, 'deduction_amount_minor');
    const deltaBig = BigInt(input.deductionAmountMinor);
    if (deltaBig <= 0n) throw new ManagerFinanceSecurityDepositsValidationException('Deduction amount must be greater than zero');
    const nextDeductBig = prevDeductBig + deltaBig;
    if (nextDeductBig > depositBig) throw new ManagerFinanceSecurityDepositsValidationException('Deduction exceeds deposit amount');
    const nextStatus = nextDeductBig === depositBig ? 'FORFEITED' : 'HELD';
    const currency = dep.currency || 'INR';

    await manager.query(
      `UPDATE public.admin_security_deposits
          SET deduction_amount_minor = $3::bigint, deduction_reason = $4,
              status = $5::public.admin_security_deposits_status_enum,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $6::uuid AND deleted_at IS NULL`,
      [libraryId, dep.branch_id, nextDeductBig.toString(), input.reason, nextStatus, id],
    );
    await postDepositDeductionLedger(manager, {
      libraryId, branchId: dep.branch_id, depositId: id,
      amountBig: deltaBig, currency, businessDate: input.businessDate,
    });

    const newDeductionMinor = depositMinorToSafeNumber(nextDeductBig, 'deductionAmountMinor');
    await recordDepositAuditAndOutbox(manager, {
      actor, libraryId, resourceId: id,
      operation: 'FINANCE_DEPOSIT_DEDUCTED', detail: `Deposit deduction applied: ${input.reason}`,
      oldValue: { deductionAmountMinor: depositMinorToSafeNumber(prevDeductBig, 'deductionAmountMinor'), status: dep.status },
      newValue: { deductionAmountMinor: newDeductionMinor, status: nextStatus, reason: input.reason },
      ...(nextStatus === 'FORFEITED'
        ? { outboxEvents: [{ eventType: MANAGER_SECURITY_DEPOSITS_EVENTS.DEPOSIT_SETTLED, aggregateId: id, payload: { memberId: dep.member_id, branchId: dep.branch_id, outcome: 'FORFEITED', deductionAmountMinor: newDeductionMinor } }] }
        : {}),
    });
    return this.readRepo.getById(manager, libraryId, id, actor);
  }

  /** Atomically applies optional damage deduction, prevents double refund, posts balanced ledger, and stores transaction_utr. */
  async refundDeposit(
    manager: EntityManager,
    libraryId: string,
    id: string,
    input: ManagerDepositRefundInput,
    actor: ManagerDepositActorContext,
  ): Promise<ManagerFinanceSecurityDepositDomain> {
    const dep = await this.lockOpenDeposit(manager, libraryId, id, actor);
    await assertNoActiveAdminRefund(manager, libraryId, id);
    const depositBig = parseSafeDepositMinor(dep.deposit_amount_minor_text, 'deposit_amount_minor');
    const prevDeductBig = parseSafeDepositMinor(dep.deduction_amount_minor_text, 'deduction_amount_minor');
    const inlineDeductBig = input.deductionAmountMinor !== undefined ? BigInt(input.deductionAmountMinor) : 0n;
    if (inlineDeductBig < 0n) throw new ManagerFinanceSecurityDepositsValidationException('Deduction amount cannot be negative');
    const nextDeductBig = prevDeductBig + inlineDeductBig;
    if (nextDeductBig > depositBig) throw new ManagerFinanceSecurityDepositsValidationException('Deduction exceeds remaining deposit balance');
    const refundableBig = depositBig - nextDeductBig;
    const processedBy = actor.actorId?.trim() || 'Manager';
    const currency = dep.currency || 'INR';
    const finalStatus = refundableBig > 0n ? 'REFUNDED' : 'FORFEITED';

    await manager.query(
      `UPDATE public.admin_security_deposits
          SET deduction_amount_minor = $3::bigint, deduction_reason = COALESCE($4, deduction_reason),
              status = $5::public.admin_security_deposits_status_enum, refunded_date = $6::date,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $7::uuid AND deleted_at IS NULL`,
      [libraryId, dep.branch_id, nextDeductBig.toString(), inlineDeductBig > 0n ? (input.deductionReason ?? 'Property/Key damage inspection deduction') : null, finalStatus, input.businessDate, id],
    );
    if (inlineDeductBig > 0n) {
      await postDepositDeductionLedger(manager, { libraryId, branchId: dep.branch_id, depositId: id, amountBig: inlineDeductBig, currency, businessDate: input.businessDate });
    }
    await postDepositRefundLedger(manager, { libraryId, branchId: dep.branch_id, depositId: id, refundableBig, mode: input.mode, currency, businessDate: input.businessDate });

    const deductionMinor = depositMinorToSafeNumber(nextDeductBig, 'deductionAmountMinor');
    const refundableMinor = depositMinorToSafeNumber(refundableBig, 'refundableMinor');
    const outboxEvents: Array<{ eventType: string; aggregateId: string; payload: Record<string, unknown> }> = [
      { eventType: MANAGER_SECURITY_DEPOSITS_EVENTS.DEPOSIT_SETTLED, aggregateId: id, payload: { memberId: dep.member_id, branchId: dep.branch_id, outcome: finalStatus, deductionAmountMinor: deductionMinor, refundableMinor } },
    ];
    if (refundableBig > 0n) {
      const refundId = randomUUID();
      await manager.query(
        `INSERT INTO public.admin_refunds (
          id, library_id, branch_id, member_id, security_deposit_id,
          deposit_held_minor, deduction_amount_minor, refund_amount_minor,
          currency, payment_method, transaction_utr, processed_date, reason, processed_by, status
        ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::bigint, $7::bigint, $8::bigint,
          $9, $10, $11, $12::date, $13, $14, 'PROCESSED'::public.admin_refunds_status_enum)`,
        [refundId, libraryId, dep.branch_id, dep.member_id, dep.id, depositBig.toString(), nextDeductBig.toString(), refundableBig.toString(), currency, input.mode, input.referenceId ?? null, input.businessDate, input.reason, processedBy],
      );
      outboxEvents.push({ eventType: MANAGER_SECURITY_DEPOSITS_EVENTS.REFUND_CREATED, aggregateId: refundId, payload: { memberId: dep.member_id, branchId: dep.branch_id, securityDepositId: id, refundAmountMinor: refundableMinor, mode: input.mode, currency, referenceId: input.referenceId ?? null } });
    }
    await recordDepositAuditAndOutbox(manager, {
      actor, libraryId, resourceId: id,
      operation: 'FINANCE_DEPOSIT_REFUNDED', detail: `Deposit settled (${finalStatus}, ${input.mode}): ${input.reason}`,
      oldValue: { status: dep.status, deductionAmountMinor: depositMinorToSafeNumber(prevDeductBig, 'deductionAmountMinor') },
      newValue: { status: finalStatus, refundedDate: input.businessDate, deductionAmountMinor: deductionMinor, refundableMinor, mode: input.mode, referenceId: input.referenceId ?? null },
      outboxEvents,
    });
    return this.readRepo.getById(manager, libraryId, id, actor);
  }

  private async lockOpenDeposit(manager: EntityManager, libraryId: string, id: string, actor: ManagerDepositActorContext): Promise<ManagerDepositLockedRow> {
    const rows = (await manager.query(
      `SELECT id, branch_id, member_id,
              COALESCE(deposit_amount_minor, 0)::bigint::text AS deposit_amount_minor_text,
              COALESCE(deduction_amount_minor, 0)::bigint::text AS deduction_amount_minor_text,
              currency, status::text AS status
         FROM public.admin_security_deposits
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, id],
    )) as ManagerDepositLockedRow[];
    const dep = rows[0];
    if (!dep) throw new ManagerFinanceSecurityDepositsNotFoundException('Security deposit record not found');
    if (actor.actorBranchId && dep.branch_id !== actor.actorBranchId) throw new ManagerFinanceSecurityDepositsForbiddenException('Cross-branch access denied');
    if (dep.status === 'REFUNDED' || dep.status === 'FORFEITED') throw new ManagerFinanceSecurityDepositsConflictException(`Deposit is already ${dep.status}`);
    return dep;
  }
}
