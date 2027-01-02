// RESPONSIBILITY: Atomic audit_logs, registered outbox writer, and balanced double-entry admission financials helper.
// FLOW: ManagerMembersNewAdmissionRepository -> manager-members-new-admission-audit.helper.ts -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';

import { MANAGER_NEW_ADMISSION_EVENTS } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-constants/manager-members-new-admission.constants.js';
import { SQL_CONVERT_ENQUIRY, SQL_INSERT_DEPOSIT, SQL_INSERT_PROMISE, SQL_QUERY_4, SQL_QUERY_5 } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-sql.constants.js';
import type { EntityManager } from 'typeorm';
import type { AdmissionOutboxEventItem, ManagerAdmissionActorContext } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-types/manager-members-new-admission.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function resolveActorDisplayName(manager: EntityManager, libraryId: string, actorId: string | null | undefined): Promise<string> {
  const trimmed = actorId?.trim();
  if (!trimmed) return 'Front Desk';
  if (!UUID_RE.test(trimmed)) return trimmed.slice(0, 120);
  const rows = (await manager.query(
    `SELECT COALESCE(
       (SELECT NULLIF(BTRIM(s.name), '')
          FROM public.admin_staff s
         WHERE s.library_id = $2::uuid AND s.master_user_id = $1::uuid AND s.deleted_at IS NULL
         LIMIT 1),
       (SELECT COALESCE(NULLIF(BTRIM(u.display_name), ''), NULLIF(BTRIM(u.email), ''))
          FROM public.users u
         WHERE u.id = $1::uuid AND u.deleted_at IS NULL
         LIMIT 1),
       'Front Desk'
     ) AS display_name`,
    [trimmed, libraryId],
  )) as Array<{ display_name?: string | null }>;
  const resolved = rows[0]?.display_name?.trim();
  return resolved && !UUID_RE.test(resolved) ? resolved.slice(0, 120) : 'Front Desk';
}
const CASH_ACCOUNT_BY_MODE: Record<string, string> = {
  UPI: 'UPI_CLEARING', CARD: 'CARD_SETTLEMENT', BANK: 'BANK_SETTLEMENT', BANK_TRANSFER: 'BANK_SETTLEMENT',
};

export function toAdmUuidOrNull(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  return UUID_RE.test(trimmed) ? trimmed : null;
}

async function postJournalPair(
  manager: EntityManager,
  p: { libraryId: string; branchId: string; sourceType: string; sourceId: string; entryDate: string; debitAccount: string; creditAccount: string; amountMinor: bigint; currency: string },
): Promise<void> {
  if (p.amountMinor <= 0n) return;
  await manager.query(
    `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
     VALUES ($1::uuid, $2::uuid, $8::uuid, $11, $9::uuid, $10::date, $3::uuid, $4, 'DEBIT', $5::bigint, $6),
            ($7::uuid, $2::uuid, $8::uuid, $11, $9::uuid, $10::date, $3::uuid, $12, 'CREDIT', $5::bigint, $6)`,
    [randomUUID(), p.libraryId, randomUUID(), p.debitAccount, p.amountMinor.toString(), p.currency, randomUUID(), p.branchId, p.sourceId, p.entryDate, p.sourceType, p.creditAccount],
  );
}

export async function insertAdmissionFinancialsAndEnquiry(
  manager: EntityManager,
  input: {
    readonly libraryId: string; readonly branchId: string; readonly memberId: string; readonly planId: string | null;
    readonly shiftId: string; readonly seatCode: string | null; readonly joinDate: string; readonly expiryDate: string;
    readonly amountPaidMinor: bigint; readonly dueMinor: bigint; readonly discountMinor: bigint; readonly securityDepositMinor: bigint;
    readonly currency: string; readonly paymentMode: string; readonly appliedCouponId: string | null;
    readonly promiseDueDate?: string; readonly promiseRemarks: string | null; readonly paymentRemarks?: string | null; readonly enquiryId?: string;
    readonly actorId: string | null; readonly outboxEvents: AdmissionOutboxEventItem[];
  },
): Promise<{ receiptNumber: string; paymentStatus: 'PAID' | 'PENDING' }> {
  const totalMinor = input.amountPaidMinor + input.dueMinor;
  const baseMinor = totalMinor + input.discountMinor;
  const paymentStatus: 'PAID' | 'PENDING' = input.amountPaidMinor > 0n ? 'PAID' : (input.dueMinor > 0n ? 'PENDING' : 'PAID');
  const cashAccount = CASH_ACCOUNT_BY_MODE[String(input.paymentMode).toUpperCase()] ?? 'CASH_RECEIPTS';

  await manager.query(SQL_QUERY_4, [
    randomUUID(), input.libraryId, input.branchId, input.memberId, input.planId, input.shiftId,
    input.joinDate, input.expiryDate, baseMinor.toString(), input.discountMinor.toString(),
    totalMinor.toString(), input.amountPaidMinor.toString(), input.dueMinor.toString(), input.currency,
  ]);
  const paymentId = randomUUID();
  const receiptNumber = `RCP-ADM-${input.joinDate.replaceAll('-', '')}-${randomBytes(3).toString('hex').toUpperCase()}`;
  const actorDisplayName = await resolveActorDisplayName(manager, input.libraryId, input.actorId);
  await manager.query(SQL_QUERY_5, [
    paymentId, input.libraryId, input.branchId, receiptNumber, input.memberId, input.appliedCouponId,
    input.joinDate, input.amountPaidMinor.toString(), input.currency, input.paymentMode, actorDisplayName, paymentStatus,
    (input.paymentRemarks ?? '').trim().slice(0, 250) || null,
  ]);
  // Balanced accrual double-entry: DR AR / CR Revenue (gross), DR Discount / CR AR, DR Cash / CR AR.
  await postJournalPair(manager, { libraryId: input.libraryId, branchId: input.branchId, sourceType: 'ADMISSION', sourceId: paymentId, entryDate: input.joinDate, debitAccount: 'ACCOUNTS_RECEIVABLE', creditAccount: 'MEMBER_FEE_REVENUE', amountMinor: baseMinor, currency: input.currency });
  await postJournalPair(manager, { libraryId: input.libraryId, branchId: input.branchId, sourceType: 'PAYMENT_DISCOUNT', sourceId: paymentId, entryDate: input.joinDate, debitAccount: input.appliedCouponId ? 'COUPON_DISCOUNT_EXPENSE' : 'MANUAL_DISCOUNT_EXPENSE', creditAccount: 'ACCOUNTS_RECEIVABLE', amountMinor: input.discountMinor, currency: input.currency });
  await postJournalPair(manager, { libraryId: input.libraryId, branchId: input.branchId, sourceType: 'ADMISSION', sourceId: paymentId, entryDate: input.joinDate, debitAccount: cashAccount, creditAccount: 'ACCOUNTS_RECEIVABLE', amountMinor: input.amountPaidMinor, currency: input.currency });

  input.outboxEvents.push({
    eventType: MANAGER_NEW_ADMISSION_EVENTS.PAYMENT_CREATED, aggregateId: paymentId,
    payload: { paymentId, memberId: input.memberId, branchId: input.branchId, receiptNumber, amountMinor: input.amountPaidMinor.toString(), dueMinor: input.dueMinor.toString(), status: paymentStatus, currency: input.currency, mode: input.paymentMode },
  });
  if (input.securityDepositMinor > 0n) {
    const depId = randomUUID();
    await manager.query(SQL_INSERT_DEPOSIT, [depId, input.libraryId, input.branchId, input.memberId, input.securityDepositMinor.toString(), input.currency, actorDisplayName, input.joinDate, input.seatCode, input.paymentMode]);
    await postJournalPair(manager, { libraryId: input.libraryId, branchId: input.branchId, sourceType: 'SECURITY_DEPOSIT', sourceId: depId, entryDate: input.joinDate, debitAccount: cashAccount, creditAccount: 'SECURITY_DEPOSIT_LIABILITY', amountMinor: input.securityDepositMinor, currency: input.currency });
    input.outboxEvents.push({ eventType: MANAGER_NEW_ADMISSION_EVENTS.DEPOSIT_CREATED, aggregateId: depId, payload: { depositId: depId, memberId: input.memberId, branchId: input.branchId, amountMinor: input.securityDepositMinor.toString(), currency: input.currency } });
  }
  if (input.dueMinor > 0n && input.promiseDueDate) {
    await manager.query(SQL_INSERT_PROMISE, [randomUUID(), input.libraryId, input.branchId, input.memberId, input.dueMinor.toString(), input.currency, input.promiseDueDate, input.promiseRemarks]);
  }
  if (input.enquiryId) {
    await manager.query(SQL_CONVERT_ENQUIRY, [input.libraryId, input.branchId, input.enquiryId, input.memberId]);
    input.outboxEvents.push({ eventType: MANAGER_NEW_ADMISSION_EVENTS.ENQUIRY_UPDATED, aggregateId: input.enquiryId, payload: { enquiryId: input.enquiryId, memberId: input.memberId, branchId: input.branchId, status: 'CONVERTED' } });
  }
  return { receiptNumber, paymentStatus };
}

function getReferralMinorFactor(currency = 'INR'): bigint {
  const code = /^[A-Z]{3}$/.test(currency.toUpperCase()) ? currency.toUpperCase() : 'INR';
  try {
    const digits = new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2;
    return 10n ** BigInt(digits);
  } catch {
    return 100n;
  }
}

/** Auto-credits referrer ONLY when admin_library_pricing_rules.config.defaultReferralBonus > 0. */
export async function applyConfiguredReferralBonusOnAdmissionTx(
  manager: EntityManager,
  input: {
    readonly libraryId: string; readonly branchId: string; readonly referrerMemberId: string;
    readonly referredMemberName: string; readonly currency: string; readonly joinDate: string;
    readonly bonusMinor: bigint; readonly outboxEvents: AdmissionOutboxEventItem[];
  },
): Promise<string | null> {
  if (input.bonusMinor <= 0n) return null;
  const referralId = randomUUID();
  const factor = getReferralMinorFactor(input.currency);
  const points = Number((input.bonusMinor + factor / 2n) / factor);
  await manager.query(
    `INSERT INTO public.admin_referrals (
       id, library_id, branch_id, referrer_member_id, referred_member_names,
       bonus_earned_minor, redeemed_minor, balance_minor, currency, planned_method
     ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::jsonb, $6::bigint, 0, $6::bigint, $7, 'CASH_UPI')`,
    [referralId, input.libraryId, input.branchId, input.referrerMemberId, JSON.stringify([input.referredMemberName]), input.bonusMinor.toString(), input.currency],
  );
  await manager.query(
    `UPDATE public.admin_members
        SET referral_points = COALESCE(referral_points, 0) + $3, revision = revision + 1, updated_at = NOW()
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $4::uuid AND deleted_at IS NULL`,
    [input.libraryId, input.branchId, points, input.referrerMemberId],
  );
  await postJournalPair(manager, {
    libraryId: input.libraryId, branchId: input.branchId, sourceType: 'REFERRAL_BONUS', sourceId: referralId,
    entryDate: input.joinDate, debitAccount: 'REFERRAL_PROMOTION_EXPENSE', creditAccount: 'MEMBER_REFERRAL_LIABILITY',
    amountMinor: input.bonusMinor, currency: input.currency,
  });
  input.outboxEvents.push({
    eventType: 'FINANCE.REFERRAL.CREATED', aggregateId: referralId,
    payload: { referralId, branchId: input.branchId, referrerMemberId: input.referrerMemberId, bonusMinor: input.bonusMinor.toString() },
  });
  return referralId;
}

export async function recordAdmissionAuditAndOutbox(
  manager: EntityManager,
  input: { readonly actor: ManagerAdmissionActorContext; readonly libraryId: string; readonly resourceId: string; readonly detail: string; readonly newValue: Readonly<Record<string, unknown>>; readonly outboxEvents: ReadonlyArray<AdmissionOutboxEventItem>; readonly operation?: string },
): Promise<void> {
  const actorId = toAdmUuidOrNull(input.actor.actorId);
  const requestId = toAdmUuidOrNull(input.actor.requestId);
  await manager.query(
    `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, library_id, old_value, new_value, detail)
     VALUES ($1::uuid, $2::uuid, $3, $9, NOW(), 'SUCCESS', 'admin_members', $4::text, $5::uuid, $6::uuid, '{}'::jsonb, $7::jsonb, $8)`,
    [randomUUID(), actorId, input.actor.actorRole ?? null, input.resourceId, requestId, input.libraryId, JSON.stringify(input.newValue), input.detail.slice(0, 255), input.operation ?? 'MEMBER_ADMITTED'],
  );
  for (const evt of input.outboxEvents) {
    await manager.query(
      `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
       VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
      [randomUUID(), randomUUID(), evt.eventType, evt.aggregateId, JSON.stringify({ libraryId: input.libraryId, actorId, requestId, ...evt.payload })],
    );
  }
}
