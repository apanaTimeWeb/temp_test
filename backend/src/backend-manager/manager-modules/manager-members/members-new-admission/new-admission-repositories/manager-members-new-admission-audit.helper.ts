// RESPONSIBILITY: Atomic audit_logs, registered outbox writer, and admission financial side-effects helper.
// FLOW: ManagerMembersNewAdmissionRepository -> manager-members-new-admission-audit.helper.ts -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';

import { MANAGER_NEW_ADMISSION_EVENTS } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-constants/manager-members-new-admission.constants.js';
import { SQL_CONVERT_ENQUIRY, SQL_INSERT_DEPOSIT, SQL_INSERT_PROMISE, SQL_QUERY_4, SQL_QUERY_5 } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-sql.constants.js';
import type { EntityManager } from 'typeorm';
import type { AdmissionOutboxEventItem, ManagerAdmissionActorContext } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-types/manager-members-new-admission.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function toAdmUuidOrNull(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  return UUID_RE.test(trimmed) ? trimmed : null;
}

export async function insertAdmissionFinancialsAndEnquiry(
  manager: EntityManager,
  input: {
    readonly libraryId: string; readonly branchId: string; readonly memberId: string; readonly planId: string;
    readonly shiftId: string; readonly seatCode: string | null; readonly joinDate: string; readonly expiryDate: string;
    readonly amountPaidMinor: bigint; readonly dueMinor: bigint; readonly discountMinor: bigint; readonly securityDepositMinor: bigint;
    readonly currency: string; readonly paymentMode: string; readonly appliedCouponId: string | null;
    readonly promiseDueDate?: string; readonly promiseRemarks: string | null; readonly enquiryId?: string;
    readonly actorId: string | null; readonly outboxEvents: AdmissionOutboxEventItem[];
  },
): Promise<{ receiptNumber: string }> {
  const totalMinor = input.amountPaidMinor + input.dueMinor;
  const baseMinor = totalMinor + input.discountMinor;
  await manager.query(SQL_QUERY_4, [
    randomUUID(), input.libraryId, input.branchId, input.memberId, input.planId, input.shiftId,
    input.joinDate, input.expiryDate, baseMinor.toString(), input.discountMinor.toString(),
    totalMinor.toString(), input.amountPaidMinor.toString(), input.dueMinor.toString(), input.currency,
  ]);
  const paymentId = randomUUID();
  const receiptNumber = `RCP-ADM-${input.joinDate.replaceAll('-', '')}-${randomBytes(3).toString('hex').toUpperCase()}`;
  await manager.query(SQL_QUERY_5, [
    paymentId, input.libraryId, input.branchId, receiptNumber, input.memberId, input.appliedCouponId,
    input.joinDate, input.amountPaidMinor.toString(), input.currency, input.paymentMode, input.actorId ?? 'Front Desk',
  ]);
  if (input.amountPaidMinor > 0n) {
    await manager.query(
      `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES ($1::uuid, $2::uuid, $8::uuid, 'ADMISSION', $9::uuid, $10::date, $3::uuid, $4, 'DEBIT', $5::bigint, $6),
              ($7::uuid, $2::uuid, $8::uuid, 'ADMISSION', $9::uuid, $10::date, $3::uuid, 'MEMBER_FEE_REVENUE', 'CREDIT', $5::bigint, $6)`,
      [randomUUID(), input.libraryId, randomUUID(), ({ UPI: 'UPI_CLEARING', CARD: 'CARD_SETTLEMENT', BANK: 'BANK_SETTLEMENT', BANK_TRANSFER: 'BANK_SETTLEMENT' } as Record<string, string>)[String(input.paymentMode).toUpperCase()] ?? 'CASH_RECEIPTS', input.amountPaidMinor.toString(), input.currency, randomUUID(), input.branchId, paymentId, input.joinDate],
    );
  }
  if (input.appliedCouponId && input.discountMinor > 0n) {
    await manager.query(
      `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES ($1::uuid, $2::uuid, $7::uuid, 'PAYMENT_DISCOUNT', $8::uuid, $9::date, $3::uuid, 'COUPON_DISCOUNT_EXPENSE', 'DEBIT', $4::bigint, $5),
              ($6::uuid, $2::uuid, $7::uuid, 'PAYMENT_DISCOUNT', $8::uuid, $9::date, $3::uuid, 'ACCOUNTS_RECEIVABLE', 'CREDIT', $4::bigint, $5)`,
      [randomUUID(), input.libraryId, randomUUID(), input.discountMinor.toString(), input.currency, randomUUID(), input.branchId, paymentId, input.joinDate],
    );
  }
  input.outboxEvents.push({
    eventType: MANAGER_NEW_ADMISSION_EVENTS.PAYMENT_CREATED, aggregateId: paymentId,
    payload: { paymentId, memberId: input.memberId, branchId: input.branchId, receiptNumber, amountMinor: input.amountPaidMinor.toString(), currency: input.currency, mode: input.paymentMode },
  });
  if (input.securityDepositMinor > 0n) {
    const depId = randomUUID();
    await manager.query(SQL_INSERT_DEPOSIT, [depId, input.libraryId, input.branchId, input.memberId, input.securityDepositMinor.toString(), input.currency, input.actorId ?? 'Front Desk', input.joinDate, input.seatCode]);
    await manager.query(
      `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES ($1::uuid, $2::uuid, $8::uuid, 'SECURITY_DEPOSIT', $9::uuid, $10::date, $3::uuid, $4, 'DEBIT', $5::bigint, $6),
              ($7::uuid, $2::uuid, $8::uuid, 'SECURITY_DEPOSIT', $9::uuid, $10::date, $3::uuid, 'SECURITY_DEPOSIT_LIABILITY', 'CREDIT', $5::bigint, $6)`,
      [randomUUID(), input.libraryId, randomUUID(), ({ UPI: 'UPI_CLEARING', CARD: 'CARD_SETTLEMENT', BANK: 'BANK_SETTLEMENT', BANK_TRANSFER: 'BANK_SETTLEMENT' } as Record<string, string>)[String(input.paymentMode).toUpperCase()] ?? 'CASH_RECEIPTS', input.securityDepositMinor.toString(), input.currency, randomUUID(), input.branchId, depId, input.joinDate],
    );
    input.outboxEvents.push({ eventType: MANAGER_NEW_ADMISSION_EVENTS.DEPOSIT_CREATED, aggregateId: depId, payload: { depositId: depId, memberId: input.memberId, branchId: input.branchId, amountMinor: input.securityDepositMinor.toString(), currency: input.currency } });
  }
  if (input.dueMinor > 0n && input.promiseDueDate) {
    await manager.query(SQL_INSERT_PROMISE, [randomUUID(), input.libraryId, input.branchId, input.memberId, input.dueMinor.toString(), input.currency, input.promiseDueDate, input.promiseRemarks]);
  }
  if (input.enquiryId) {
    await manager.query(SQL_CONVERT_ENQUIRY, [input.libraryId, input.branchId, input.enquiryId, input.memberId]);
    input.outboxEvents.push({ eventType: MANAGER_NEW_ADMISSION_EVENTS.ENQUIRY_UPDATED, aggregateId: input.enquiryId, payload: { enquiryId: input.enquiryId, memberId: input.memberId, branchId: input.branchId, status: 'CONVERTED' } });
  }
  return { receiptNumber };
}

export async function recordAdmissionAuditAndOutbox(
  manager: EntityManager,
  input: { readonly actor: ManagerAdmissionActorContext; readonly libraryId: string; readonly resourceId: string; readonly detail: string; readonly newValue: Readonly<Record<string, unknown>>; readonly outboxEvents: ReadonlyArray<AdmissionOutboxEventItem> },
): Promise<void> {
  const actorId = toAdmUuidOrNull(input.actor.actorId);
  const requestId = toAdmUuidOrNull(input.actor.requestId);
  await manager.query(
    `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, library_id, old_value, new_value, detail)
     VALUES ($1::uuid, $2::uuid, $3, 'MEMBER_ADMITTED', NOW(), 'SUCCESS', 'admin_members', $4::text, $5::uuid, $6::uuid, '{}'::jsonb, $7::jsonb, $8)`,
    [randomUUID(), actorId, input.actor.actorRole ?? null, input.resourceId, requestId, input.libraryId, JSON.stringify(input.newValue), input.detail.slice(0, 255)],
  );
  for (const evt of input.outboxEvents) {
    await manager.query(
      `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
       VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
      [randomUUID(), randomUUID(), evt.eventType, evt.aggregateId, JSON.stringify({ libraryId: input.libraryId, actorId, requestId, ...evt.payload })],
    );
  }
}
