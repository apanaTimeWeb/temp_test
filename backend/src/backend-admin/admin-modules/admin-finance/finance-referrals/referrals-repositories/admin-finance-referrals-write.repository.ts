// RESPONSIBILITY: Parameterized write SQL queries for referrals, payout vouchers, double-entry ledger, audit, and outbox.
// FLOW: AdminFinanceReferralsRepository -> write.repository.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { ADMIN_FINANCE_REFERRALS_EVENT_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-constants/admin-finance-referrals.constants.js';
import { AdminFinanceReferralsTransactionFailedException } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-exceptions/admin-finance-referrals.exceptions.js';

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
    const journalId = randomUUID();
    await manager.query(
      `INSERT INTO public.ledger_entries
         (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES
         ($1::uuid, $2::uuid, $3::uuid, 'REFERRAL_PROMOTION_EXPENSE', 'DEBIT', $4::bigint, $5),
         ($6::uuid, $2::uuid, $3::uuid, 'MEMBER_REFERRAL_LIABILITY', 'CREDIT', $4::bigint, $5)`,
      [randomUUID(), input.libraryId, journalId, String(input.bonusEarnedMinor), input.currency, randomUUID()],
    );
    const pts = (BigInt(input.bonusEarnedMinor) + 50n) / 100n;
    await manager.query(
      `UPDATE public.admin_members SET referral_points = COALESCE(referral_points, 0) + $3::bigint, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [input.libraryId, input.referrerMemberId, pts.toString()],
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
        RETURNING currency, branch_id::text AS branch_id`,
      [libraryId, referralId, String(input.amountMinor), branchId ?? null],
    ),
  ) as Array<{ currency: string; branch_id: string }>;
  if (!debited[0]) return null;

  const rows = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_referral_payout_vouchers
         (id, library_id, branch_id, referral_id, amount_minor, currency, mode, utr_reference, authorized_by, notes, student_upi, sub_channel, invoice_credit_note, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::bigint, $6, $7::public.admin_referral_payout_vouchers_mode_enum, $8, $9, $10, $11, $12, $13, 0)
       RETURNING id::text AS id, branch_id::text AS branch_id, referral_id::text AS referral_id,
                 amount_minor::text AS amount_minor, currency, mode, utr_reference, authorized_by, notes, student_upi, sub_channel, invoice_credit_note, created_at`,
      [randomUUID(), libraryId, debited[0].branch_id, referralId, String(input.amountMinor), debited[0].currency, input.mode, input.utrReference, input.authorizedBy, input.notes, input.studentUpi ?? null, input.subChannel ?? null, input.invoiceCreditNote ?? null],
    ),
  ) as VoucherSqlRow[];
  if (!rows[0]) throw new AdminFinanceReferralsTransactionFailedException();

  if (BigInt(input.amountMinor) > 0n) {
    const journalId = randomUUID();
    await manager.query(
      `INSERT INTO public.ledger_entries
         (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES
         ($1::uuid, $2::uuid, $3::uuid, 'MEMBER_REFERRAL_LIABILITY', 'DEBIT', $4::bigint, $5),
         ($6::uuid, $2::uuid, $3::uuid, 'REFERRAL_VOUCHER_PAYOUT', 'CREDIT', $4::bigint, $5)`,
      [randomUUID(), libraryId, journalId, String(input.amountMinor), rows[0].currency, randomUUID()],
    );
  }
  return mapVoucherRow(rows[0]);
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
    const journalId = randomUUID();
    await manager.query(
      `INSERT INTO public.ledger_entries
         (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES
         ($1::uuid, $2::uuid, $3::uuid, 'MEMBER_REFERRAL_LIABILITY', 'DEBIT', $4::bigint, $5),
         ($6::uuid, $2::uuid, $3::uuid, 'REFERRAL_PROMOTION_EXPENSE', 'CREDIT', $4::bigint, $5)`,
      [randomUUID(), input.libraryId, journalId, bonusMinor.toString(), input.currency, randomUUID()],
    );
    const pts = (bonusMinor + 50n) / 100n;
    await manager.query(
      `UPDATE public.admin_members
          SET referral_points = GREATEST(0, COALESCE(referral_points, 0) - $3::bigint),
              revision = revision + 1, updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [input.libraryId, input.referrerMemberId, pts.toString()],
    );
  }
  return true;
}
