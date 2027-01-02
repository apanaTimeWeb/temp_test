// RESPONSIBILITY: Parameterized write SQL queries for referrals, payout vouchers, double-entry ledger, audit, and outbox.
// FLOW: AdminFinanceReferralsRepository -> write.repository.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { ADMIN_FINANCE_REFERRALS_EVENT_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-constants/admin-finance-referrals.constants.js';
import {
  AdminFinanceReferralsConflictException,
  AdminFinanceReferralsTransactionFailedException,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-exceptions/admin-finance-referrals.exceptions.js';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  mapReferralRow,
  mapVoucherRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-mappers/admin-finance-referrals.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminFinanceReferralDomain,
  AdminFinanceReferralVoucherDomain,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-domain/admin-finance-referrals.domain.js';
import type {
  ReferralAuditLogInput,
  ReferralCreateInput,
  ReferralOutboxEventInput,
  ReferralSqlRow,
  ReferralVoucherCreateInput,
  VoucherSqlRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-types/admin-finance-referrals.types.js';

export async function insertReferralAndLedger(
  manager: EntityManager,
  input: ReferralCreateInput,
): Promise<AdminFinanceReferralDomain> {
  const rows = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_referrals
         (id, library_id, branch_id, referrer_member_id, referred_member_names, bonus_earned_minor, redeemed_minor, balance_minor, currency, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::jsonb, $6::bigint, 0, $6::bigint, $7, 0)
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                 (SELECT b.name FROM public.branches b WHERE b.id = public.admin_referrals.branch_id AND b.library_id = public.admin_referrals.library_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name,
                 referrer_member_id::text AS referrer_member_id,
                 (SELECT m.name FROM public.admin_members m WHERE m.id = public.admin_referrals.referrer_member_id AND m.library_id = public.admin_referrals.library_id AND m.deleted_at IS NULL LIMIT 1) AS referrer_name,
                 (SELECT m.member_code FROM public.admin_members m WHERE m.id = public.admin_referrals.referrer_member_id AND m.library_id = public.admin_referrals.library_id AND m.deleted_at IS NULL LIMIT 1) AS referrer_code,
                 (SELECT m.phone FROM public.admin_members m WHERE m.id = public.admin_referrals.referrer_member_id AND m.library_id = public.admin_referrals.library_id AND m.deleted_at IS NULL LIMIT 1) AS referrer_phone,
                 referred_member_names,
                 bonus_earned_minor::text AS bonus_earned_minor, redeemed_minor::text AS redeemed_minor,
                 balance_minor::text AS balance_minor, currency, created_at`,
      [randomUUID(), input.libraryId, input.branchId, input.referrerMemberId, JSON.stringify(input.referredMemberNames), String(input.bonusEarnedMinor), input.currency],
    ),
  ) as ReferralSqlRow[];
  if (!rows[0]) throw new AdminFinanceReferralsTransactionFailedException();

  if (BigInt(input.bonusEarnedMinor) > 0n) {
    const tzRows = (await manager.query(
      `SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'UTC'))::date::text AS tenant_today
         FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1`,
      [input.libraryId],
    )) as Array<{ tenant_today?: string | null }>;
    const entryDate = tzRows[0]?.tenant_today ? String(tzRows[0].tenant_today).slice(0, 10) : new Date().toISOString().slice(0, 10);
    const journalId = randomUUID();
    await manager.query(
      `INSERT INTO public.ledger_entries
         (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES
         ($1::uuid, $2::uuid, $7::uuid, 'REFERRAL_BONUS', $8::uuid, $9::date, $3::uuid, 'REFERRAL_PROMOTION_EXPENSE', 'DEBIT', $4::bigint, $5),
         ($6::uuid, $2::uuid, $7::uuid, 'REFERRAL_BONUS', $8::uuid, $9::date, $3::uuid, 'MEMBER_REFERRAL_LIABILITY', 'CREDIT', $4::bigint, $5)`,
      [randomUUID(), input.libraryId, journalId, String(input.bonusEarnedMinor), input.currency, randomUUID(), input.branchId, rows[0].id, entryDate],
    );
    const pts = (BigInt(input.bonusEarnedMinor) + 50n) / 100n;
    await manager.query(
      `UPDATE public.admin_members SET referral_points = COALESCE(referral_points, 0) + $3::bigint, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND branch_id = $4::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [input.libraryId, input.referrerMemberId, pts.toString(), input.branchId],
    );
  }
  return mapReferralRow(rows[0]);
}

export async function debitAndIssueVoucher(
  manager: EntityManager,
  libraryId: string,
  referralId: string,
  input: ReferralVoucherCreateInput,
  branchId?: string,
): Promise<AdminFinanceReferralVoucherDomain | null> {
  if (input.utrReference?.trim()) {
    const dupUtr = (await manager.query(
      `SELECT id FROM public.admin_referral_payout_vouchers
        WHERE library_id = $1::uuid AND LOWER(BTRIM(utr_reference)) = LOWER(BTRIM($2))
          AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId, input.utrReference.trim()],
    )) as Array<{ id: string }>;
    if (dupUtr.length > 0) {
      throw new AdminFinanceReferralsConflictException('A referral payout voucher with this UTR reference already exists');
    }
  }
  const debited = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_referrals
          SET redeemed_minor = redeemed_minor + $3::bigint,
              balance_minor = balance_minor - $3::bigint,
              revision = revision + 1,
              updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($4::uuid IS NULL OR branch_id = $4::uuid)
          AND balance_minor >= $3::bigint AND deleted_at IS NULL
        RETURNING currency, branch_id::text AS branch_id, referrer_member_id::text AS referrer_member_id`,
      [libraryId, referralId, String(input.amountMinor), branchId ?? null],
    ),
  ) as Array<{ currency: string; branch_id: string; referrer_member_id: string }>;
  if (!debited[0]) return null;

  const tzRows = (await manager.query(
    `SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'UTC'))::date::text AS tenant_today
       FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1`,
    [libraryId],
  )) as Array<{ tenant_today?: string | null }>;
  const entryDate = tzRows[0]?.tenant_today ? String(tzRows[0].tenant_today).slice(0, 10) : new Date().toISOString().slice(0, 10);
  const lockedDayRows = (await manager.query(
    `SELECT id FROM public.admin_daily_settlements
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
        AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
    [libraryId, debited[0].branch_id, entryDate],
  )) as Array<{ id: string }>;
  if (lockedDayRows.length > 0) {
    throw new AdminFinanceReferralsConflictException('Daily settlement for this date is APPROVED and locked');
  }
  const resolvedAuthorizer = await resolveReferralActorDisplayName(manager, libraryId, input.authorizedBy);

  const rows = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_referral_payout_vouchers
         (id, library_id, branch_id, referral_id, amount_minor, currency, mode, utr_reference, authorized_by, notes, student_upi, sub_channel, invoice_credit_note, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::bigint, $6, $7::public.admin_referral_payout_vouchers_mode_enum, $8, $9, $10, $11, $12, $13, 0)
       RETURNING id::text AS id, branch_id::text AS branch_id, referral_id::text AS referral_id,
                 amount_minor::text AS amount_minor, currency, mode, utr_reference, authorized_by, notes, student_upi, sub_channel, invoice_credit_note, created_at`,
      [randomUUID(), libraryId, debited[0].branch_id, referralId, String(input.amountMinor), debited[0].currency, input.mode, input.utrReference, resolvedAuthorizer, input.notes, input.studentUpi ?? null, input.subChannel ?? null, input.invoiceCreditNote ?? null],
    ),
  ) as VoucherSqlRow[];
  if (!rows[0]) throw new AdminFinanceReferralsTransactionFailedException();

  if (BigInt(input.amountMinor) > 0n) {
    const voucherAmtBig = BigInt(input.amountMinor);
    if (input.mode === 'FEE_ADJUSTMENT') {
      const mDueRows = (await manager.query(
        `SELECT COALESCE(due_fee_minor, 0)::text AS due_fee_minor, currency
           FROM public.admin_members
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL
          FOR UPDATE`,
        [libraryId, debited[0].branch_id, debited[0].referrer_member_id],
      )) as Array<{ due_fee_minor?: string | null; currency?: string | null }>;
      const mDueBig = BigInt(mDueRows[0]?.due_fee_minor ?? '0');
      if (mDueRows[0]?.currency && mDueRows[0].currency.toUpperCase() !== rows[0].currency.toUpperCase()) {
        throw new AdminFinanceReferralsConflictException('Member currency does not match referral voucher currency');
      }
      if (voucherAmtBig > mDueBig) {
        throw new AdminFinanceReferralsConflictException('Fee adjustment voucher exceeds member pending due balance');
      }
      await manager.query(
        `UPDATE public.admin_members
            SET due_fee_minor = GREATEST(0, COALESCE(due_fee_minor, 0) - $3::bigint),
                fee_status = (CASE WHEN GREATEST(0, COALESCE(due_fee_minor, 0) - $3::bigint) = 0 THEN 'PAID' ELSE 'DUE' END)::public.admin_members_fee_status_enum,
                revision = revision + 1, updated_at = CURRENT_TIMESTAMP
          WHERE library_id = $1::uuid AND branch_id = $4::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, debited[0].referrer_member_id, voucherAmtBig.toString(), debited[0].branch_id],
      );
      await manager.query(
        `UPDATE public.manager_member_subscriptions
            SET due_amount_minor = GREATEST(0, due_amount_minor - $3::bigint),
                updated_at = CURRENT_TIMESTAMP
          WHERE id = (
            SELECT id FROM public.manager_member_subscriptions
             WHERE library_id = $1::uuid AND branch_id = $4::uuid AND member_id = $2::uuid
               AND status::text IN ('ACTIVE', 'EXPIRED') AND deleted_at IS NULL
             ORDER BY end_date DESC, created_at DESC LIMIT 1
          )`,
        [libraryId, debited[0].referrer_member_id, voucherAmtBig.toString(), debited[0].branch_id],
      );
    }
    const journalId = randomUUID();
    const isUpiSub = Boolean(input.studentUpi?.trim()) || (input.subChannel ?? '').toUpperCase().includes('UPI');
    const creditAccount = input.mode === 'CASH_UPI'
      ? (isUpiSub ? 'UPI_CLEARING' : 'CASH_RECEIPTS')
      : input.mode === 'FEE_ADJUSTMENT'
        ? 'ACCOUNTS_RECEIVABLE'
        : 'REFERRAL_VOUCHER_PAYOUT';
    await manager.query(
      `INSERT INTO public.ledger_entries
         (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES
         ($1::uuid, $2::uuid, $7::uuid, 'REFERRAL_VOUCHER', $8::uuid, $9::date, $3::uuid, 'MEMBER_REFERRAL_LIABILITY', 'DEBIT', $4::bigint, $5),
         ($6::uuid, $2::uuid, $7::uuid, 'REFERRAL_VOUCHER', $8::uuid, $9::date, $3::uuid, $10, 'CREDIT', $4::bigint, $5)`,
      [randomUUID(), libraryId, journalId, String(input.amountMinor), rows[0].currency, randomUUID(), debited[0].branch_id, rows[0].id, entryDate, creditAccount],
    );
    const scale = getReferralCurrencyScale(rows[0].currency);
    const pts = (voucherAmtBig + scale / 2n) / scale;
    await manager.query(
      `UPDATE public.admin_members
          SET referral_points = GREATEST(0, COALESCE(referral_points, 0) - $3::bigint),
              revision = revision + 1, updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND branch_id = $4::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, debited[0].referrer_member_id, pts.toString(), debited[0].branch_id],
    );
  }
  return mapVoucherRow(rows[0]);
}

async function resolveReferralActorDisplayName(manager: EntityManager, libraryId: string, rawActor: string | null | undefined): Promise<string> {
  const raw = rawActor?.trim() ?? '';
  if (!raw) return 'Admin';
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
  return users[0]?.name?.slice(0, 120) || 'Admin';
}

export async function insertReferralAuditLog(manager: EntityManager, input: ReferralAuditLogInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.audit_logs (
       id, library_id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, old_value, new_value
     ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', 'admin_referrals', $6, $7::uuid, $8::jsonb, $9::jsonb)`,
    [randomUUID(), input.libraryId, input.actorId, input.actorRole, input.operation, input.resourceId, input.requestId, input.oldValue ? JSON.stringify(input.oldValue) : null, input.newValue ? JSON.stringify(input.newValue) : null],
  );
}

export async function insertReferralOutboxEvent(manager: EntityManager, input: ReferralOutboxEventInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::integer, NOW(), 0, 'PENDING')`,
    [randomUUID(), randomUUID(), input.eventType, input.aggregateId, JSON.stringify(input.payload), ADMIN_FINANCE_REFERRALS_EVENT_SCHEMA_VERSION],
  );
}

function getReferralCurrencyScale(currency?: string | null): bigint {
  const c = (currency ?? 'INR').trim().toUpperCase();
  if (['JPY', 'KRW', 'VND', 'CLP', 'IDR', 'ISK', 'PYG', 'UGX'].includes(c)) return 1n;
  if (['BHD', 'JOD', 'KWD', 'OMR', 'TND'].includes(c)) return 1000n;
  return 100n;
}

export async function softDeleteReferralAndReverse(
  manager: EntityManager,
  input: { libraryId: string; referralId: string; referrerMemberId: string; bonusEarnedMinor: string; currency: string; branchId?: string },
): Promise<boolean> {
  const deleted = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_referrals
          SET deleted_at = clock_timestamp(), revision = revision + 1, updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($3::uuid IS NULL OR branch_id = $3::uuid)
          AND redeemed_minor = 0 AND deleted_at IS NULL
        RETURNING id::text AS id`,
      [input.libraryId, input.referralId, input.branchId ?? null],
    ),
  ) as Array<{ id: string }>;
  if (!deleted[0]) return false;

  const bonusMinor = BigInt(input.bonusEarnedMinor || '0');
  if (bonusMinor > 0n) {
    const tzRows = (await manager.query(
      `SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'UTC'))::date::text AS tenant_today
         FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1`,
      [input.libraryId],
    )) as Array<{ tenant_today?: string | null }>;
    const entryDate = tzRows[0]?.tenant_today ? String(tzRows[0].tenant_today).slice(0, 10) : new Date().toISOString().slice(0, 10);
    if (input.branchId) {
      const lockedRows = (await manager.query(
        `SELECT id FROM public.admin_daily_settlements
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
            AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
        [input.libraryId, input.branchId, entryDate],
      )) as Array<{ id: string }>;
      if (lockedRows.length > 0) {
        throw new AdminFinanceReferralsConflictException('Daily settlement for this date is APPROVED and locked');
      }
    }
    const journalId = randomUUID();
    await manager.query(
      `INSERT INTO public.ledger_entries
         (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES
         ($1::uuid, $2::uuid, $7::uuid, 'REFERRAL_BONUS_REVERSAL', $8::uuid, $9::date, $3::uuid, 'MEMBER_REFERRAL_LIABILITY', 'DEBIT', $4::bigint, $5),
         ($6::uuid, $2::uuid, $7::uuid, 'REFERRAL_BONUS_REVERSAL', $8::uuid, $9::date, $3::uuid, 'REFERRAL_PROMOTION_EXPENSE', 'CREDIT', $4::bigint, $5)`,
      [randomUUID(), input.libraryId, journalId, bonusMinor.toString(), input.currency, randomUUID(), input.branchId ?? null, input.referralId, entryDate],
    );
    const scale = getReferralCurrencyScale(input.currency);
    const pts = (bonusMinor + scale / 2n) / scale;
    await manager.query(
      `UPDATE public.admin_members
          SET referral_points = GREATEST(0, COALESCE(referral_points, 0) - $3::bigint),
              revision = revision + 1, updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND ($4::uuid IS NULL OR branch_id = $4::uuid) AND id = $2::uuid AND deleted_at IS NULL`,
      [input.libraryId, input.referrerMemberId, pts.toString(), input.branchId ?? null],
    );
  }
  return true;
}
