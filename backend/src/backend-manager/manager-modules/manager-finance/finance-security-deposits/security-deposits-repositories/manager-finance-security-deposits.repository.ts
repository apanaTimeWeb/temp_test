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
  postDepositCollectLedger,
  postDepositDeductionLedger,
  postDepositRefundLedger,
  resolveDepositActorDisplayName,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-repositories/manager-finance-security-deposits-ledger.helper.js';
import { ManagerFinanceSecurityDepositsReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-repositories/manager-finance-security-deposits-read.repository.js';

import type { EntityManager } from 'typeorm';
import type { ManagerFinanceSecurityDepositDomain } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-domain/manager-finance-security-deposits.domain.js';
import type {
  ManagerDepositActorContext,
  ManagerDepositCreateInput,
  ManagerDepositDeductInput,
  ManagerDepositRefundInput,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-types/manager-finance-security-deposits.types.js';

@Injectable()
export class ManagerFinanceSecurityDepositsRepository {
  constructor(private readonly readRepo: ManagerFinanceSecurityDepositsReadRepository) {}

  /** Collects a new HELD security deposit atomically with balanced clearing/liability journal, audit, and outbox. */
  async createDeposit(manager: EntityManager, libraryId: string, input: ManagerDepositCreateInput, actor: ManagerDepositActorContext): Promise<ManagerFinanceSecurityDepositDomain> {
    const mRows = (await manager.query(
      `SELECT m.id, m.branch_id, COALESCE(m.currency, 'INR') AS currency, st.seat_code AS seat_code FROM public.admin_members m LEFT JOIN public.admin_seats st ON st.id = m.seat_id AND st.library_id = m.library_id AND st.branch_id = m.branch_id AND st.deleted_at IS NULL WHERE m.library_id = $1::uuid AND m.id = $2::uuid AND m.deleted_at IS NULL FOR UPDATE OF m`,
      [libraryId, input.memberId],
    )) as Array<{ id: string; branch_id: string; currency: string; seat_code?: string | null }>;
    const member = mRows[0];
    if (!member) throw new ManagerFinanceSecurityDepositsNotFoundException('Member not found');
    if (actor.actorBranchId && member.branch_id !== actor.actorBranchId) throw new ManagerFinanceSecurityDepositsForbiddenException('Cross-branch access denied');
    const amountBig = BigInt(input.depositAmountMinor);
    if (amountBig <= 0n) throw new ManagerFinanceSecurityDepositsValidationException('Deposit amount must be greater than zero');
    const lockedCreateDay = (await manager.query(
      `SELECT id FROM public.admin_daily_settlements
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
          AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
      [libraryId, member.branch_id, input.collectedDate.slice(0, 10)],
    )) as Array<{ id: string }>;
    if (lockedCreateDay.length > 0) {
      throw new ManagerFinanceSecurityDepositsConflictException('Daily settlement for this date is APPROVED and locked; deposits cannot be recorded.');
    }
    const collectedBy = await resolveDepositActorDisplayName(manager, libraryId, actor.actorId);
    const depositId = randomUUID();
    const currency = member.currency || 'INR';
    await manager.query(
      `INSERT INTO public.admin_security_deposits (id, library_id, branch_id, member_id, deposit_amount_minor, deduction_amount_minor, currency, mode, collected_by, collected_date, seat_code, status, revision) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::bigint, 0, $6, $7, $8, $9::date, $10, 'HELD'::public.admin_security_deposits_status_enum, 0)`,
      [depositId, libraryId, member.branch_id, member.id, amountBig.toString(), currency, input.mode, collectedBy, input.collectedDate, input.seatCode?.trim() || member.seat_code || null],
    );
    await postDepositCollectLedger(manager, { libraryId, branchId: member.branch_id, depositId, amountBig, mode: input.mode, currency, businessDate: input.collectedDate });
    await recordDepositAuditAndOutbox(manager, {
      actor, libraryId, resourceId: depositId, operation: 'FINANCE_DEPOSIT_COLLECTED', detail: `Collected ${input.mode} security deposit`, oldValue: {},
      newValue: { memberId: member.id, depositAmountMinor: input.depositAmountMinor, mode: input.mode, currency, collectedDate: input.collectedDate, status: 'HELD' },
      outboxEvents: [{ eventType: MANAGER_SECURITY_DEPOSITS_EVENTS.DEPOSIT_CREATED, aggregateId: depositId, payload: { memberId: member.id, branchId: member.branch_id, depositAmountMinor: input.depositAmountMinor, mode: input.mode, currency, status: 'HELD' } }],
    });
    return this.readRepo.getById(manager, libraryId, depositId, actor);
  }

  /** Records a deposit deduction atomically with active-refund guard, balanced ledger, revision bump, and audit/outbox. */
  async deductDeposit(
    manager: EntityManager,
    libraryId: string,
    id: string,
    input: ManagerDepositDeductInput,
    actor: ManagerDepositActorContext,
  ): Promise<ManagerFinanceSecurityDepositDomain> {
    const dep = await this.readRepo.lockOpenDeposit(manager, libraryId, id, actor);
    await assertNoActiveAdminRefund(manager, libraryId, id);
    const lockedDeductDay = (await manager.query(
      `SELECT id FROM public.admin_daily_settlements
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
          AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
      [libraryId, dep.branch_id, input.businessDate.slice(0, 10)],
    )) as Array<{ id: string }>;
    if (lockedDeductDay.length > 0) {
      throw new ManagerFinanceSecurityDepositsConflictException('Daily settlement for this date is APPROVED and locked; deductions cannot be recorded.');
    }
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
    if (nextStatus === 'FORFEITED') {
      await manager.query(
        `UPDATE public.manager_alumni_records
            SET deposit_settlement_status = 'SETTLED'::public.manager_alumni_records_deposit_settlement_status_enum,
                updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid AND deleted_at IS NULL`,
        [libraryId, dep.branch_id, dep.member_id],
      );
    }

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
    const dep = await this.readRepo.lockOpenDeposit(manager, libraryId, id, actor);
    await assertNoActiveAdminRefund(manager, libraryId, id);
    const lockedRefundDay = (await manager.query(
      `SELECT id FROM public.admin_daily_settlements
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
          AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
      [libraryId, dep.branch_id, input.businessDate.slice(0, 10)],
    )) as Array<{ id: string }>;
    if (lockedRefundDay.length > 0) {
      throw new ManagerFinanceSecurityDepositsConflictException('Daily settlement for this date is APPROVED and locked; deposit refunds cannot be recorded.');
    }
    const dueRows = (await manager.query(
      `SELECT COALESCE(m.due_fee_minor, 0)::bigint::text AS due_fee_minor,
              COALESCE((SELECT SUM(GREATEST(f.amount_minor - f.waived_minor - COALESCE(f.paid_minor, 0), 0))
                          FROM public.manager_fines f
                         WHERE f.library_id = m.library_id AND f.branch_id = m.branch_id AND f.member_id = m.id
                           AND UPPER(COALESCE(f.currency, 'INR')) = UPPER(COALESCE(m.currency, 'INR'))
                           AND f.status::text IN ('PENDING', 'PARTIAL', 'OVERDUE') AND f.deleted_at IS NULL), 0)::bigint::text AS unpaid_fine_minor
         FROM public.admin_members m
        WHERE m.library_id = $1::uuid AND m.branch_id = $2::uuid AND m.id = $3::uuid AND m.deleted_at IS NULL
        FOR UPDATE OF m`,
      [libraryId, dep.branch_id, dep.member_id],
    )) as Array<{ due_fee_minor?: string; unpaid_fine_minor?: string }>;
    const dueBig = BigInt(dueRows[0]?.due_fee_minor ?? '0');
    const fineBig = BigInt(dueRows[0]?.unpaid_fine_minor ?? '0');
    if (dueBig > 0n || fineBig > 0n) {
      throw new ManagerFinanceSecurityDepositsConflictException('Cannot refund security deposit while member has unpaid fees or fines. Collect or deduct dues first.');
    }
    const depositBig = parseSafeDepositMinor(dep.deposit_amount_minor_text, 'deposit_amount_minor');
    const prevDeductBig = parseSafeDepositMinor(dep.deduction_amount_minor_text, 'deduction_amount_minor');
    const inlineDeductBig = input.deductionAmountMinor !== undefined ? BigInt(input.deductionAmountMinor) : 0n;
    if (inlineDeductBig < 0n) throw new ManagerFinanceSecurityDepositsValidationException('Deduction amount cannot be negative');
    const nextDeductBig = prevDeductBig + inlineDeductBig;
    if (nextDeductBig > depositBig) throw new ManagerFinanceSecurityDepositsValidationException('Deduction exceeds remaining deposit balance');
    const refundableBig = depositBig - nextDeductBig;
    const processedBy = await resolveDepositActorDisplayName(manager, libraryId, actor.actorId);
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
    const alumniStatus = finalStatus === 'REFUNDED' ? 'REFUNDED' : 'SETTLED';
    await manager.query(
      `UPDATE public.manager_alumni_records
          SET deposit_settlement_status = $4::public.manager_alumni_records_deposit_settlement_status_enum,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, dep.branch_id, dep.member_id, alumniStatus],
    );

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
}
