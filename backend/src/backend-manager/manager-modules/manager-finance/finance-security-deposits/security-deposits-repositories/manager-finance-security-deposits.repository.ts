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

  /** Records a deposit deduction atomically with BigInt bounds, enum cast, revision bump, and audit/outbox. */
  async deductDeposit(
    manager: EntityManager,
    libraryId: string,
    id: string,
    input: ManagerDepositDeductInput,
    actor: ManagerDepositActorContext,
  ): Promise<ManagerFinanceSecurityDepositDomain> {
    const dep = await this.lockOpenDeposit(manager, libraryId, id, actor);
    const depositBig = parseSafeDepositMinor(dep.deposit_amount_minor_text, 'deposit_amount_minor');
    const prevDeductBig = parseSafeDepositMinor(dep.deduction_amount_minor_text, 'deduction_amount_minor');
    const nextDeductBig = prevDeductBig + BigInt(input.deductionAmountMinor);
    if (nextDeductBig > depositBig) {
      throw new ManagerFinanceSecurityDepositsValidationException('Deduction exceeds deposit amount');
    }
    const nextStatus = nextDeductBig === depositBig ? 'FORFEITED' : 'HELD';

    await manager.query(
      `UPDATE public.admin_security_deposits
          SET deduction_amount_minor = $3::bigint,
              deduction_reason = $4,
              status = $5::public.admin_security_deposits_status_enum,
              revision = revision + 1,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $6::uuid AND deleted_at IS NULL`,
      [libraryId, dep.branch_id, nextDeductBig.toString(), input.reason, nextStatus, id],
    );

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

  /** Refunds remaining deposit balance atomically with JWT processed_by, enum casts, revision bump, and registered events. */
  async refundDeposit(
    manager: EntityManager,
    libraryId: string,
    id: string,
    input: ManagerDepositRefundInput,
    actor: ManagerDepositActorContext,
  ): Promise<ManagerFinanceSecurityDepositDomain> {
    const dep = await this.lockOpenDeposit(manager, libraryId, id, actor);
    const depositBig = parseSafeDepositMinor(dep.deposit_amount_minor_text, 'deposit_amount_minor');
    const rawDeduct = parseSafeDepositMinor(dep.deduction_amount_minor_text, 'deduction_amount_minor');
    const dedBig = rawDeduct > depositBig ? depositBig : rawDeduct;
    const refundableBig = depositBig - dedBig;
    const processedBy = actor.actorId?.trim() || 'Manager';
    const currency = dep.currency || 'INR';

    await manager.query(
      `UPDATE public.admin_security_deposits
          SET status = 'REFUNDED'::public.admin_security_deposits_status_enum,
              refunded_date = $3::date,
              revision = revision + 1,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $4::uuid AND deleted_at IS NULL`,
      [libraryId, dep.branch_id, input.businessDate, id],
    );

    const outboxEvents: Array<{ eventType: string; aggregateId: string; payload: Record<string, unknown> }> = [
      { eventType: MANAGER_SECURITY_DEPOSITS_EVENTS.DEPOSIT_SETTLED, aggregateId: id, payload: { memberId: dep.member_id, branchId: dep.branch_id, outcome: 'REFUNDED', refundableMinor: depositMinorToSafeNumber(refundableBig, 'refundableMinor') } },
    ];

    if (depositBig > 0n) {
      const journalId = randomUUID();
      const creditAcct = ({ UPI: 'UPI_CLEARING', CARD: 'CARD_SETTLEMENT', BANK: 'BANK_SETTLEMENT', BANK_TRANSFER: 'BANK_SETTLEMENT' } as Record<string, string>)[String(input.mode).toUpperCase()] ?? 'CASH_RECEIPTS';
      await manager.query(`INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency) VALUES ($1::uuid, $2::uuid, $6::uuid, 'SECURITY_DEPOSIT', $7::uuid, $8::date, $3::uuid, 'SECURITY_DEPOSIT_LIABILITY', 'DEBIT', $4::bigint, $5)`, [randomUUID(), libraryId, journalId, depositBig.toString(), currency, dep.branch_id, id, input.businessDate]);
      if (refundableBig > 0n) await manager.query(`INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency) VALUES ($1::uuid, $2::uuid, $7::uuid, 'SECURITY_DEPOSIT', $8::uuid, $9::date, $3::uuid, $4, 'CREDIT', $5::bigint, $6)`, [randomUUID(), libraryId, journalId, creditAcct, refundableBig.toString(), currency, dep.branch_id, id, input.businessDate]);
      if (dedBig > 0n) await manager.query(`INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency) VALUES ($1::uuid, $2::uuid, $6::uuid, 'SECURITY_DEPOSIT', $7::uuid, $8::date, $3::uuid, 'DEPOSIT_FORFEIT_INCOME', 'CREDIT', $4::bigint, $5)`, [randomUUID(), libraryId, journalId, dedBig.toString(), currency, dep.branch_id, id, input.businessDate]);
    }

    if (refundableBig > 0n) {
      const refundId = randomUUID();
      await manager.query(
        `INSERT INTO public.admin_refunds (
          id, library_id, branch_id, member_id, security_deposit_id,
          deposit_held_minor, deduction_amount_minor, refund_amount_minor,
          currency, payment_method, processed_date, reason, processed_by, status
        ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::bigint, $7::bigint, $8::bigint,
          $9, $10, $11::date, $12, $13, 'PROCESSED'::public.admin_refunds_status_enum)`,
        [
          refundId, libraryId, dep.branch_id, dep.member_id, dep.id,
          depositBig.toString(), dedBig.toString(), refundableBig.toString(),
          currency, input.mode, input.businessDate, input.reason, processedBy,
        ],
      );
      outboxEvents.push({
        eventType: MANAGER_SECURITY_DEPOSITS_EVENTS.REFUND_CREATED,
        aggregateId: refundId,
        payload: { memberId: dep.member_id, branchId: dep.branch_id, securityDepositId: id, refundAmountMinor: depositMinorToSafeNumber(refundableBig, 'refundAmountMinor'), mode: input.mode, currency },
      });
    }

    await recordDepositAuditAndOutbox(manager, {
      actor, libraryId, resourceId: id,
      operation: 'FINANCE_DEPOSIT_REFUNDED', detail: `Deposit refunded (${input.mode}): ${input.reason}`,
      oldValue: { status: dep.status },
      newValue: { status: 'REFUNDED', refundedDate: input.businessDate, refundableMinor: depositMinorToSafeNumber(refundableBig, 'refundableMinor'), mode: input.mode },
      outboxEvents,
    });

    return this.readRepo.getById(manager, libraryId, id, actor);
  }

  private async lockOpenDeposit(
    manager: EntityManager,
    libraryId: string,
    id: string,
    actor: ManagerDepositActorContext,
  ): Promise<ManagerDepositLockedRow> {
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
    if (actor.actorBranchId && dep.branch_id !== actor.actorBranchId) {
      throw new ManagerFinanceSecurityDepositsForbiddenException('Cross-branch access denied');
    }
    if (dep.status === 'REFUNDED' || dep.status === 'FORFEITED') {
      throw new ManagerFinanceSecurityDepositsConflictException(`Deposit is already ${dep.status}`);
    }
    return dep;
  }
}
