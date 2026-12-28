// RESPONSIBILITY: Transactional SQL write repository for payment promises with FOR UPDATE, caps, and settlement delegation.
// FLOW: ManagerFinancePaymentPromisesService -> ManagerFinancePaymentPromisesRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  MANAGER_PAYMENT_PROMISES_LIMITS,
  type ManagerPaymentPromiseMode,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-constants/manager-finance-payment-promises.constants.js';
import {
  ManagerFinancePaymentPromisesConflictException,
  ManagerFinancePaymentPromisesForbiddenException,
  ManagerFinancePaymentPromisesNotFoundException,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-exceptions/manager-finance-payment-promises.exceptions.js';
import {
  parseSafePtpMinor,
  ptpMinorToSafeNumber,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-mappers/manager-finance-payment-promises.mapper.js';
import {
  isPtpMemberBlacklistedTx,
  recordPtpAuditAndOutbox,
  upsertMemberTrustScoreTx,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-repositories/manager-finance-payment-promises-audit.helper.js';
import { ManagerFinancePaymentPromisesReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-repositories/manager-finance-payment-promises-read.repository.js';
import { fulfillPaymentPromiseTx } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-repositories/manager-finance-payment-promises-write.helper.js';
import { assertPtpHorizon } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-services/manager-finance-payment-promises-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerFinancePaymentPromiseDomain } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-domain/manager-finance-payment-promises.domain.js';
import type {
  ManagerPtpActorContext,
  ManagerPtpCreateInput,
  ManagerPtpLockedRow,
  ManagerPtpUpdateInput,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-types/manager-finance-payment-promises.types.js';

@Injectable()
export class ManagerFinancePaymentPromisesRepository {
  constructor(private readonly readRepo: ManagerFinancePaymentPromisesReadRepository) {}

  /** Creates a single active payment promise after FOR UPDATE, due > 0, blacklist, and horizon checks. */
  async createPromise(
    manager: EntityManager,
    libraryId: string,
    input: ManagerPtpCreateInput,
    actor: ManagerPtpActorContext,
  ): Promise<ManagerFinancePaymentPromiseDomain> {
    assertPtpHorizon(input.expectedDate, input.businessDate);
    const memberRows = (await manager.query(
      `SELECT id, branch_id, currency, status::text AS status, phone, COALESCE(due_fee_minor, 0)::bigint::text AS due_fee_minor_text
         FROM public.admin_members WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, input.memberId],
    )) as Array<{ id: string; branch_id: string; currency: string; status?: string; phone?: string | null; due_fee_minor_text?: string | null }>;
    const member = memberRows[0];
    if (!member) throw new ManagerFinancePaymentPromisesNotFoundException('Member not found');
    if (actor.actorBranchId && member.branch_id !== actor.actorBranchId) throw new ManagerFinancePaymentPromisesForbiddenException('Cross-branch access denied');
    const memberStatus = (member.status ?? '').toUpperCase();
    if (memberStatus === 'BLOCKED' || memberStatus === 'EXPIRED' || (await isPtpMemberBlacklistedTx(manager, libraryId, member.branch_id, member.id, member.phone, input.businessDate))) {
      throw new ManagerFinancePaymentPromisesConflictException('Blocked, expired, or blacklisted member cannot create a payment promise');
    }
    const dueBig = parseSafePtpMinor(member.due_fee_minor_text ?? '0', 'due_fee_minor');
    if (dueBig <= 0n) throw new ManagerFinancePaymentPromisesConflictException('Member has no pending due balance for a payment promise');
    const amountBig = BigInt(input.promisedAmountMinor);
    if (amountBig > dueBig) {
      throw new ManagerFinancePaymentPromisesConflictException('Promised amount cannot exceed current pending due balance');
    }
    const activeRows = (await manager.query(
      `SELECT id FROM public.manager_payment_promises
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
          AND status::text IN ('PENDING', 'OVERDUE') AND deleted_at IS NULL LIMIT 1`,
      [libraryId, member.branch_id, member.id],
    )) as Array<{ id: string }>;
    if (activeRows.length > 0) throw new ManagerFinancePaymentPromisesConflictException('Member already has an active payment promise');

    const id = randomUUID();
    await manager.query(
      `INSERT INTO public.manager_payment_promises (id, library_id, branch_id, member_id, promised_amount_minor, currency, expected_date, times_changed, status, notes)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::bigint, $6, $7::date, 0, 'PENDING'::public.manager_payment_promises_status_enum, $8)`,
      [id, libraryId, member.branch_id, member.id, amountBig.toString(), member.currency || 'INR', input.expectedDate, input.notes],
    );
    await upsertMemberTrustScoreTx(manager, libraryId, member.branch_id, member.id);
    await recordPtpAuditAndOutbox(manager, {
      actor, libraryId, resourceType: 'manager_payment_promises', resourceId: id,
      operation: 'FINANCE_PTP_CREATED', detail: `Created payment promise for ${input.expectedDate}`,
      oldValue: {}, newValue: { memberId: member.id, promisedAmountMinor: input.promisedAmountMinor, expectedDate: input.expectedDate, status: 'PENDING' },
    });
    return this.readRepo.getById(manager, libraryId, id, input.businessDate, actor);
  }

  /** Reschedules or updates an open promise enforcing horizon, reschedule cap, and explicit notes clearing. */
  async updatePromise(
    manager: EntityManager,
    libraryId: string,
    id: string,
    input: ManagerPtpUpdateInput,
    actor: ManagerPtpActorContext,
  ): Promise<ManagerFinancePaymentPromiseDomain> {
    const existing = await this.lockPromise(manager, libraryId, id, actor);
    if (existing.status === 'FULFILLED' || existing.status === 'BROKEN') {
      throw new ManagerFinancePaymentPromisesConflictException(`Payment promise is already ${existing.status}`);
    }
    const isComputedOverdue =
      existing.status === 'OVERDUE'
      || (existing.status === 'PENDING' && existing.expected_date < input.businessDate);
    if (isComputedOverdue) {
      throw new ManagerFinancePaymentPromisesConflictException(
        'Cannot update or reschedule an OVERDUE payment promise; settle it or mark it broken',
      );
    }
    const dateChanged = Boolean(input.expectedDate && input.expectedDate !== existing.expected_date);
    if (dateChanged && input.expectedDate) {
      assertPtpHorizon(input.expectedDate, input.businessDate);
      if (Number(existing.times_changed ?? 0) >= MANAGER_PAYMENT_PROMISES_LIMITS.MAX_TIMES_CHANGED) {
        throw new ManagerFinancePaymentPromisesConflictException(`Maximum reschedule limit (${MANAGER_PAYMENT_PROMISES_LIMITS.MAX_TIMES_CHANGED}) reached`);
      }
    }
    const nextAmountStr = input.promisedAmountMinor !== undefined ? BigInt(input.promisedAmountMinor).toString() : null;
    await manager.query(
      `UPDATE public.manager_payment_promises
          SET expected_date = COALESCE($3::date, expected_date),
              promised_amount_minor = COALESCE($4::bigint, promised_amount_minor),
              notes = CASE WHEN $8::boolean THEN $5 ELSE notes END,
              times_changed = times_changed + $6,
              revision = revision + 1,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $7::uuid AND deleted_at IS NULL`,
      [libraryId, existing.branch_id, input.expectedDate ?? null, nextAmountStr, input.notes ?? null, dateChanged ? 1 : 0, id, input.notes !== undefined],
    );
    await upsertMemberTrustScoreTx(manager, libraryId, existing.branch_id, existing.member_id);
    const oldAmt = ptpMinorToSafeNumber(parseSafePtpMinor(existing.promised_amount_minor_text, 'promisedAmountMinor'), 'promisedAmountMinor');
    await recordPtpAuditAndOutbox(manager, {
      actor, libraryId, resourceType: 'manager_payment_promises', resourceId: id,
      operation: 'FINANCE_PTP_UPDATED', detail: `Updated payment promise ${id}`,
      oldValue: { expectedDate: existing.expected_date, promisedAmountMinor: oldAmt },
      newValue: { expectedDate: input.expectedDate ?? existing.expected_date, promisedAmountMinor: input.promisedAmountMinor ?? oldAmt, dateChanged },
    });
    return this.readRepo.getById(manager, libraryId, id, input.businessDate, actor);
  }

  /** Marks open PENDING/OVERDUE promise FULFILLED via write helper. */
  async markPaid(
    manager: EntityManager,
    libraryId: string,
    id: string,
    businessDate: string,
    actor: ManagerPtpActorContext,
    payment: { readonly mode?: ManagerPaymentPromiseMode; readonly txnId?: string } = {},
  ): Promise<ManagerFinancePaymentPromiseDomain> {
    const promise = await this.lockPromise(manager, libraryId, id, actor);
    await fulfillPaymentPromiseTx(manager, libraryId, promise, businessDate, actor, payment);
    return this.readRepo.getById(manager, libraryId, id, businessDate, actor);
  }

  private async lockPromise(manager: EntityManager, libraryId: string, id: string, actor: ManagerPtpActorContext): Promise<ManagerPtpLockedRow & { times_changed?: number }> {
    const rows = (await manager.query(
      `SELECT id, branch_id, member_id, COALESCE(promised_amount_minor, 0)::bigint::text AS promised_amount_minor_text, expected_date::text AS expected_date, times_changed::int AS times_changed, currency, status::text AS status
         FROM public.manager_payment_promises WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, id],
    )) as Array<ManagerPtpLockedRow & { times_changed?: number }>;
    const promise = rows[0];
    if (!promise) throw new ManagerFinancePaymentPromisesNotFoundException('Payment promise not found');
    if (actor.actorBranchId && promise.branch_id !== actor.actorBranchId) throw new ManagerFinancePaymentPromisesForbiddenException('Cross-branch access denied');
    return promise;
  }
}
