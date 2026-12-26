// RESPONSIBILITY: Transactional SQL write repository for waiving and collecting fines with live PG enum safety.
// FLOW: ManagerFinanceFinesPaymentsService -> ManagerFinanceFinesPaymentsRepository -> PostgreSQL (manager_fines, admin_payments, audit_logs, outbox_events)

import { randomBytes, randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  ManagerFinanceFinesPaymentsConflictException,
  ManagerFinanceFinesPaymentsForbiddenException,
  ManagerFinanceFinesPaymentsNotFoundException,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-exceptions/manager-finance-fines-payments.exceptions.js';
import {
  fineMinorToSafeNumber,
  parseSafeFineMinor,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-mappers/manager-finance-fines-payments.mapper.js';
import { recordFineAuditAndOutbox } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-repositories/manager-finance-fines-payments-audit.helper.js';
import { ManagerFinanceFinesPaymentsReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-repositories/manager-finance-fines-payments-read.repository.js';

import type { EntityManager } from 'typeorm';
import type { ManagerFinanceFineDomain } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-domain/manager-finance-fines-payments.domain.js';
import type {
  ManagerFineCollectInput,
  ManagerFineLockedRow,
  ManagerFinesActorContext,
  ManagerFineWaiveInput,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-types/manager-finance-fines-payments.types.js';

@Injectable()
export class ManagerFinanceFinesPaymentsRepository {
  constructor(private readonly readRepo: ManagerFinanceFinesPaymentsReadRepository) {}

  /** Waives fine partially or fully, accumulating waived_minor and transitioning to PARTIAL or WAIVED. */
  async waiveFine(
    manager: EntityManager,
    libraryId: string,
    fineId: string,
    input: ManagerFineWaiveInput,
    actor: ManagerFinesActorContext,
  ): Promise<ManagerFinanceFineDomain> {
    const fine = await this.lockOpenFine(manager, libraryId, fineId, actor);
    const amountBig = parseSafeFineMinor(fine.amount_minor_text, 'amount_minor');
    const prevWaivedBig = parseSafeFineMinor(fine.waived_minor_text, 'waived_minor');
    const remainingWaivableBig = amountBig > prevWaivedBig ? amountBig - prevWaivedBig : 0n;
    const requestedAddBig = input.waiveAmountMinor !== undefined ? BigInt(input.waiveAmountMinor) : remainingWaivableBig;
    const addBig = requestedAddBig < 0n ? 0n : (requestedAddBig > remainingWaivableBig ? remainingWaivableBig : requestedAddBig);
    const waiveBig = prevWaivedBig + addBig;
    const nextStatus = waiveBig >= amountBig ? 'WAIVED' : (waiveBig > 0n ? 'PARTIAL' : fine.status);

    await manager.query(
      `UPDATE public.manager_fines
          SET waived_minor = $3::bigint,
              waive_reason = $4,
              status = $5::public.manager_fines_status_enum,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $6::uuid AND deleted_at IS NULL`,
      [libraryId, fine.branch_id, waiveBig.toString(), input.reason, nextStatus, fineId],
    );

    await recordFineAuditAndOutbox(manager, {
      actor,
      libraryId,
      resourceType: 'manager_fines',
      resourceId: fineId,
      operation: 'FINANCE_FINE_WAIVED',
      detail: `Fine waived: ${input.reason}`,
      oldValue: {
        waivedMinor: fineMinorToSafeNumber(prevWaivedBig, 'waivedMinor'),
        status: fine.status,
      },
      newValue: {
        waivedMinor: fineMinorToSafeNumber(waiveBig, 'waivedMinor'),
        status: nextStatus,
        reason: input.reason,
      },
    });

    return this.readRepo.getFineById(manager, libraryId, fineId, actor);
  }

  /** Collects fine atomically with admin_payments insert, live PG enum casts, audit_logs, and FINANCE.PAYMENT.CREATED outbox. */
  async collectFine(
    manager: EntityManager,
    libraryId: string,
    fineId: string,
    input: ManagerFineCollectInput,
    actor: ManagerFinesActorContext,
  ): Promise<ManagerFinanceFineDomain> {
    const fine = await this.lockOpenFine(manager, libraryId, fineId, actor);
    const amountBig = parseSafeFineMinor(fine.amount_minor_text, 'amount_minor');
    const waivedBig = parseSafeFineMinor(fine.waived_minor_text, 'waived_minor');
    const payableBig = amountBig > waivedBig ? amountBig - waivedBig : 0n;
    if (payableBig === 0n) {
      throw new ManagerFinanceFinesPaymentsConflictException('Fine has no remaining payable amount');
    }
    const requestedPaidBig = input.amountPaidMinor !== undefined ? BigInt(input.amountPaidMinor) : payableBig;
    const paidNowBig = requestedPaidBig > payableBig ? payableBig : requestedPaidBig;
    const isFull = paidNowBig >= payableBig;
    const nextStatus = isFull ? 'PAID' : 'PARTIAL';
    const paymentId = randomUUID();
    const receiptNumber = `RCP-FINE-${input.businessDate.replaceAll('-', '')}-${randomBytes(3).toString('hex').toUpperCase()}`;
    const currency = fine.currency || 'INR';

    await manager.query(
      `INSERT INTO public.admin_payments (
        id, library_id, branch_id, receipt_number, member_id, payment_date, amount_minor,
        late_fee_minor, currency, mode, txn_id, received_by, status, remark
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::date, 0,
        $7::bigint, $8, $9::public.admin_payments_mode_enum, $10, $11, 'PAID'::public.admin_payments_status_enum, $12
      )`,
      [
        paymentId, libraryId, fine.branch_id, receiptNumber, fine.member_id, input.businessDate,
        paidNowBig.toString(), currency, input.mode, input.txnId ?? null, input.receivedBy, input.remark,
      ],
    );

    await manager.query(
      `UPDATE public.admin_members
          SET total_paid_minor = COALESCE(total_paid_minor, 0) + $3::bigint,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $4::uuid AND deleted_at IS NULL`,
      [libraryId, fine.branch_id, paidNowBig.toString(), fine.member_id],
    );

    await manager.query(
      `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES ($1::uuid, $2::uuid, $8::uuid, 'FINE_PAYMENT', $9::uuid, $10::date, $3::uuid, $4, 'DEBIT', $5::bigint, $6),
              ($7::uuid, $2::uuid, $8::uuid, 'FINE_PAYMENT', $9::uuid, $10::date, $3::uuid, 'FINE_REVENUE', 'CREDIT', $5::bigint, $6)`,
      [randomUUID(), libraryId, randomUUID(), ({ UPI: 'UPI_CLEARING', CARD: 'CARD_SETTLEMENT', BANK: 'BANK_SETTLEMENT', BANK_TRANSFER: 'BANK_SETTLEMENT' } as Record<string, string>)[String(input.mode).toUpperCase()] ?? 'CASH_RECEIPTS', paidNowBig.toString(), currency, randomUUID(), fine.branch_id, paymentId, input.businessDate],
    );

    await manager.query(
      `UPDATE public.manager_fines
          SET payment_id = $3::uuid,
              status = $4::public.manager_fines_status_enum,
              paid_at = CASE WHEN $4 = 'PAID' THEN NOW() ELSE paid_at END,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $5::uuid AND deleted_at IS NULL`,
      [libraryId, fine.branch_id, paymentId, nextStatus, fineId],
    );

    const paidNowMinor = fineMinorToSafeNumber(paidNowBig, 'paidNowMinor');
    await recordFineAuditAndOutbox(manager, {
      actor,
      libraryId,
      resourceType: 'admin_payments',
      resourceId: paymentId,
      operation: 'FINANCE_FINE_COLLECTED',
      detail: `Collected ${input.mode} fine receipt ${receiptNumber}`,
      oldValue: { status: fine.status, payableMinor: fineMinorToSafeNumber(payableBig, 'payableMinor') },
      newValue: { paymentId, receiptNumber, paidMinor: paidNowMinor, mode: input.mode, status: nextStatus },
      paymentOutbox: {
        paymentId,
        payload: {
          fineId,
          memberId: fine.member_id,
          branchId: fine.branch_id,
          receiptNumber,
          lateFeeMinor: paidNowMinor,
          mode: input.mode,
          paymentDate: input.businessDate,
          currency,
        },
      },
    });

    return this.readRepo.getFineById(manager, libraryId, fineId, actor);
  }

  private async lockOpenFine(
    manager: EntityManager,
    libraryId: string,
    fineId: string,
    actor: ManagerFinesActorContext,
  ): Promise<ManagerFineLockedRow> {
    const rows = (await manager.query(
      `SELECT id, branch_id, member_id,
              COALESCE(amount_minor, 0)::bigint::text AS amount_minor_text,
              COALESCE(waived_minor, 0)::bigint::text AS waived_minor_text,
              currency, status::text AS status
         FROM public.manager_fines
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, fineId],
    )) as ManagerFineLockedRow[];
    const fine = rows[0];
    if (!fine) throw new ManagerFinanceFinesPaymentsNotFoundException('Fine record not found');
    if (actor.actorBranchId && fine.branch_id !== actor.actorBranchId) {
      throw new ManagerFinanceFinesPaymentsForbiddenException('Cross-branch access denied');
    }
    if (fine.status === 'PAID' || fine.status === 'WAIVED') {
      throw new ManagerFinanceFinesPaymentsConflictException(`Fine is already ${fine.status}`);
    }
    return fine;
  }
}
