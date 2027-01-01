// RESPONSIBILITY: Transactional SQL write repository for waiving and collecting fines with paid_minor tracking and revision guards.
// FLOW: ManagerFinanceFinesPaymentsService -> ManagerFinanceFinesPaymentsRepository -> PostgreSQL (manager_fines, manager_fine_payments, admin_payments, ledger_entries)

import { randomBytes, randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  ManagerFinanceFinesPaymentsConflictException,
  ManagerFinanceFinesPaymentsForbiddenException,
  ManagerFinanceFinesPaymentsNotFoundException,
  ManagerFinanceFinesPaymentsValidationException,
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

const DEBIT_ACCOUNT_MAP: Readonly<Record<string, string>> = {
  UPI: 'UPI_CLEARING',
  CARD: 'CARD_SETTLEMENT',
  BANK: 'BANK_SETTLEMENT',
  BANK_TRANSFER: 'BANK_SETTLEMENT',
};

@Injectable()
export class ManagerFinanceFinesPaymentsRepository {
  constructor(private readonly readRepo: ManagerFinanceFinesPaymentsReadRepository) {}

  /** Issues a new member fine inside tenant/branch scope with enum cast, audit trail, and outbox event. */
  async createFine(
    manager: EntityManager,
    libraryId: string,
    input: {
      memberId: string;
      fineType: string;
      amountMinor: number;
      dueDate: string;
      daysOverdue: number;
      reason?: string;
    },
    actor: ManagerFinesActorContext,
  ): Promise<ManagerFinanceFineDomain> {
    const memberRows = (await manager.query(
      `SELECT id::text AS id, branch_id::text AS branch_id, currency, status::text AS status
         FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, input.memberId],
    )) as Array<{ id: string; branch_id: string; currency?: string | null; status?: string | null }>;
    const member = memberRows[0];
    if (!member) {
      throw new ManagerFinanceFinesPaymentsNotFoundException('Member not found');
    }
    if (actor.actorBranchId && member.branch_id !== actor.actorBranchId) {
      throw new ManagerFinanceFinesPaymentsForbiddenException('Cross-branch access denied');
    }
    const fineId = randomUUID();
    const amountBig = BigInt(input.amountMinor);
    const currency = (member.currency || 'INR').trim().toUpperCase().slice(0, 3) || 'INR';
    await manager.query(
      `INSERT INTO public.manager_fines (
         id, library_id, branch_id, member_id, fine_type, amount_minor,
         waived_minor, paid_minor, currency, days_overdue, due_date, waive_reason, status, revision
       ) VALUES (
         $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::public.manager_fines_fine_type_enum, $6::bigint,
         0, 0, $7, $8::int, $9::date, $10, 'PENDING'::public.manager_fines_status_enum, 0
       )`,
      [
        fineId, libraryId, member.branch_id, member.id, input.fineType,
        amountBig.toString(), currency, Math.max(0, Math.trunc(input.daysOverdue)),
        input.dueDate, input.reason ? input.reason.slice(0, 255) : null,
      ],
    );
    await recordFineAuditAndOutbox(manager, {
      actor, libraryId, resourceType: 'manager_fines', resourceId: fineId,
      operation: 'FINANCE_FINE_CREATED', detail: `Issued ${input.fineType} fine for member ${member.id}`,
      oldValue: {},
      newValue: {
        fineId, memberId: member.id, fineType: input.fineType,
        amountMinor: fineMinorToSafeNumber(amountBig, 'amountMinor'), dueDate: input.dueDate, status: 'PENDING',
      },
    });
    return this.readRepo.getFineById(manager, libraryId, fineId, actor);
  }

  /** Waives remaining unpaid balance partially or fully with strict bounds, paid_minor awareness, and revision bump. */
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
    const prevPaidBig = parseSafeFineMinor(fine.paid_minor_text ?? '0', 'paid_minor');
    const remainingBig = amountBig > prevWaivedBig + prevPaidBig ? amountBig - prevWaivedBig - prevPaidBig : 0n;
    if (remainingBig === 0n) {
      throw new ManagerFinanceFinesPaymentsConflictException('Fine has no remaining waivable balance');
    }
    const requestedAddBig = input.waiveAmountMinor !== undefined ? BigInt(input.waiveAmountMinor) : remainingBig;
    if (requestedAddBig <= 0n || requestedAddBig > remainingBig) {
      throw new ManagerFinanceFinesPaymentsValidationException(
        `Waive amount must be between 1 and ${remainingBig.toString()} minor units`,
      );
    }
    const waiveBig = prevWaivedBig + requestedAddBig;
    const nextStatus = waiveBig + prevPaidBig >= amountBig ? 'WAIVED' : 'PARTIAL';

    await manager.query(
      `UPDATE public.manager_fines
          SET waived_minor = $3::bigint,
              waive_reason = $4,
              status = $5::public.manager_fines_status_enum,
              revision = revision + 1,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $6::uuid AND deleted_at IS NULL`,
      [libraryId, fine.branch_id, waiveBig.toString(), input.reason, nextStatus, fineId],
    );

    await recordFineAuditAndOutbox(manager, {
      actor, libraryId, resourceType: 'manager_fines', resourceId: fineId,
      operation: 'FINANCE_FINE_WAIVED', detail: `Fine waived: ${input.reason}`,
      oldValue: { waivedMinor: fineMinorToSafeNumber(prevWaivedBig, 'waivedMinor'), paidMinor: fineMinorToSafeNumber(prevPaidBig, 'paidMinor'), status: fine.status },
      newValue: { waivedMinor: fineMinorToSafeNumber(waiveBig, 'waivedMinor'), status: nextStatus, reason: input.reason },
    });
    return this.readRepo.getFineById(manager, libraryId, fineId, actor);
  }

  /** Collects fine atomically with paid_minor accumulation, join linkage, strict overpayment 400, revision bump, ledger, and outbox. */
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
    const prevPaidBig = parseSafeFineMinor(fine.paid_minor_text ?? '0', 'paid_minor');
    const payableBig = amountBig > waivedBig + prevPaidBig ? amountBig - waivedBig - prevPaidBig : 0n;
    if (payableBig === 0n) {
      throw new ManagerFinanceFinesPaymentsConflictException('Fine has no remaining payable amount');
    }
    const requestedPaidBig = input.amountPaidMinor !== undefined ? BigInt(input.amountPaidMinor) : payableBig;
    if (requestedPaidBig <= 0n || requestedPaidBig > payableBig) {
      throw new ManagerFinanceFinesPaymentsValidationException(
        `Payment amount must be between 1 and ${payableBig.toString()} minor units`,
      );
    }
    const lockedDayRows = (await manager.query(
      `SELECT id FROM public.admin_daily_settlements
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
          AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
      [libraryId, fine.branch_id, input.businessDate.slice(0, 10)],
    )) as Array<{ id: string }>;
    if (lockedDayRows.length > 0) {
      throw new ManagerFinanceFinesPaymentsConflictException('Daily settlement for this date is APPROVED and locked; fine payments cannot be recorded.');
    }
    const nextPaidBig = prevPaidBig + requestedPaidBig;
    const isFull = nextPaidBig + waivedBig >= amountBig;
    const nextStatus = isFull ? 'PAID' : 'PARTIAL';
    const paymentId = randomUUID();
    const receiptNumber = `RCP-FINE-${input.businessDate.replaceAll('-', '')}-${randomBytes(3).toString('hex').toUpperCase()}`;
    const currency = fine.currency || 'INR';

    const receivedBy = await resolveFineActorDisplayName(manager, libraryId, input.receivedBy);
    await manager.query(
      `INSERT INTO public.admin_payments (id, library_id, branch_id, receipt_number, member_id, payment_date, amount_minor, late_fee_minor, currency, mode, txn_id, received_by, status, remark)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::date, 0, $7::bigint, $8, $9::public.admin_payments_mode_enum, $10, $11, 'PAID'::public.admin_payments_status_enum, $12)`,
      [paymentId, libraryId, fine.branch_id, receiptNumber, fine.member_id, input.businessDate, requestedPaidBig.toString(), currency, input.mode, input.txnId ?? null, receivedBy, input.remark],
    );
    await manager.query(
      `INSERT INTO public.manager_fine_payments (id, library_id, branch_id, fine_id, payment_id, amount_minor, currency)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::bigint, $7)`,
      [randomUUID(), libraryId, fine.branch_id, fineId, paymentId, requestedPaidBig.toString(), currency],
    );
    await manager.query(
      `UPDATE public.admin_members
          SET total_paid_minor = COALESCE(total_paid_minor, 0) + $3::bigint,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $4::uuid AND deleted_at IS NULL`,
      [libraryId, fine.branch_id, requestedPaidBig.toString(), fine.member_id],
    );
    const debitAccount = DEBIT_ACCOUNT_MAP[String(input.mode).toUpperCase()] ?? 'CASH_RECEIPTS';
    await manager.query(
      `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES ($1::uuid, $2::uuid, $8::uuid, 'FINE_PAYMENT', $9::uuid, $10::date, $3::uuid, $4, 'DEBIT', $5::bigint, $6),
              ($7::uuid, $2::uuid, $8::uuid, 'FINE_PAYMENT', $9::uuid, $10::date, $3::uuid, 'FINE_REVENUE', 'CREDIT', $5::bigint, $6)`,
      [randomUUID(), libraryId, randomUUID(), debitAccount, requestedPaidBig.toString(), currency, randomUUID(), fine.branch_id, paymentId, input.businessDate],
    );
    await manager.query(
      `UPDATE public.manager_fines
          SET paid_minor = COALESCE(paid_minor, 0) + $5::bigint,
              payment_id = COALESCE(payment_id, $3::uuid),
              status = $4::public.manager_fines_status_enum,
              paid_at = CASE WHEN $4 = 'PAID' THEN NOW() ELSE paid_at END,
              revision = revision + 1,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $6::uuid AND deleted_at IS NULL`,
      [libraryId, fine.branch_id, paymentId, nextStatus, requestedPaidBig.toString(), fineId],
    );

    const paidNowMinor = fineMinorToSafeNumber(requestedPaidBig, 'paidNowMinor');
    await recordFineAuditAndOutbox(manager, {
      actor, libraryId, resourceType: 'admin_payments', resourceId: paymentId,
      operation: 'FINANCE_FINE_COLLECTED', detail: `Collected ${input.mode} fine receipt ${receiptNumber}`,
      oldValue: { status: fine.status, paidMinor: fineMinorToSafeNumber(prevPaidBig, 'paidMinor'), payableMinor: fineMinorToSafeNumber(payableBig, 'payableMinor') },
      newValue: { paymentId, receiptNumber, paidMinor: paidNowMinor, totalPaidMinor: fineMinorToSafeNumber(nextPaidBig, 'totalPaidMinor'), mode: input.mode, status: nextStatus },
      paymentOutbox: {
        paymentId,
        payload: { fineId, memberId: fine.member_id, branchId: fine.branch_id, receiptNumber, lateFeeMinor: paidNowMinor, mode: input.mode, paymentDate: input.businessDate, currency },
      },
    });
    return this.readRepo.getFineById(manager, libraryId, fineId, actor);
  }

  /** Persists add_to_renewal flag on an open fine inside tenant/branch scope. */
  async setAddToRenewal(
    manager: EntityManager,
    libraryId: string,
    fineId: string,
    addToRenewal: boolean,
    actor: ManagerFinesActorContext,
  ): Promise<ManagerFinanceFineDomain> {
    const fine = await this.lockOpenFine(manager, libraryId, fineId, actor);
    await manager.query(
      `UPDATE public.manager_fines
          SET add_to_renewal = $3::boolean, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $4::uuid AND deleted_at IS NULL`,
      [libraryId, fine.branch_id, addToRenewal, fineId],
    );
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
              COALESCE(paid_minor, 0)::bigint::text AS paid_minor_text,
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

async function resolveFineActorDisplayName(manager: EntityManager, libraryId: string, rawActor: string | null | undefined): Promise<string> {
  const raw = rawActor?.trim() ?? '';
  if (!raw) return 'Front Desk';
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(raw)) return raw.slice(0, 120);
  const staff = (await manager.query(
    `SELECT NULLIF(BTRIM(name), '') AS name FROM public.admin_staff WHERE library_id = $1::uuid AND deleted_at IS NULL AND (id = $2::uuid OR master_user_id = $2::uuid) LIMIT 1`,
    [libraryId, raw],
  )) as Array<{ name?: string | null }>;
  if (staff[0]?.name) return staff[0].name.slice(0, 120);
  const users = (await manager.query(
    `SELECT COALESCE(NULLIF(BTRIM(display_name), ''), NULLIF(BTRIM(email), '')) AS name FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
    [raw],
  )) as Array<{ name?: string | null }>;
  return users[0]?.name?.slice(0, 120) || 'Front Desk';
}
