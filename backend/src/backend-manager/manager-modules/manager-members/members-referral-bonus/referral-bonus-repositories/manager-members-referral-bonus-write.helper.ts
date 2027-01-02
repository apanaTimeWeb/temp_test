// RESPONSIBILITY: Pure write/validation helpers for referral creation fraud checks, strict payout modes, balanced payout journals, and voucher reversal.
// FLOW: ManagerMembersReferralBonusRepository -> write.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import {
  ManagerMembersReferralBonusConflictException,
  ManagerMembersReferralBonusForbiddenException,
  ManagerMembersReferralBonusNotFoundException,
  ManagerMembersReferralBonusValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-exceptions/manager-members-referral-bonus.exceptions.js';

import { minorToRoundedMajorBigInt } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-mappers/manager-members-referral-bonus.mapper.js';
import type { EntityManager } from 'typeorm';
import type { ManagerReferralActorContext } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-types/manager-members-referral-bonus.types.js';

export type ReferralVoucherDbMode = 'CASH_UPI' | 'FEE_ADJUSTMENT';

export function resolveStrictPayoutMode(rawMethod?: string): ReferralVoucherDbMode {
  const normalized = (rawMethod ?? '').trim().toUpperCase();
  if (!normalized || normalized === 'FEE_ADJUSTMENT') return 'FEE_ADJUSTMENT';
  if (normalized === 'CASH_UPI' || normalized === 'UPI' || normalized === 'CASH') return 'CASH_UPI';
  throw new ManagerMembersReferralBonusValidationException('Invalid payout method. Allowed: FEE_ADJUSTMENT, CASH_UPI');
}

export async function validateReferralParticipants(
  manager: EntityManager,
  libraryId: string,
  input: { readonly referrerMemberId: string; readonly referredMemberId?: string; readonly referredMemberName: string },
  actor: ManagerReferralActorContext,
): Promise<{ referrerId: string; branchId: string; currency: string; referredName: string }> {
  const referrerRows = (await manager.query(
    `SELECT id, branch_id, name, currency, status::text AS status FROM public.admin_members
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
    [libraryId, input.referrerMemberId],
  )) as Array<{ id: string; branch_id: string; name?: string; currency: string; status?: string }>;
  const member = referrerRows[0];
  if (!member) throw new ManagerMembersReferralBonusNotFoundException('Referrer member not found');
  if (actor.actorBranchId && member.branch_id !== actor.actorBranchId) {
    throw new ManagerMembersReferralBonusForbiddenException('Cross-branch access denied');
  }
  const statusUpper = String(member.status ?? 'ACTIVE').toUpperCase();
  if (statusUpper !== 'ACTIVE') {
    throw new ManagerMembersReferralBonusConflictException('Only ACTIVE members can earn referral bonuses');
  }

  let canonicalReferredName = input.referredMemberName.trim();
  if (input.referredMemberId) {
    if (input.referredMemberId === member.id) {
      throw new ManagerMembersReferralBonusConflictException('Referrer and referred member cannot be the same');
    }
    const referredRows = (await manager.query(
      `SELECT id, name FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, input.referredMemberId],
    )) as Array<{ id: string; name?: string }>;
    if (!referredRows[0]) {
      throw new ManagerMembersReferralBonusNotFoundException('Referred member not found');
    }
    if (referredRows[0].name?.trim()) canonicalReferredName = referredRows[0].name.trim();
  }
  if (member.name && canonicalReferredName.toLowerCase() === member.name.trim().toLowerCase()) {
    throw new ManagerMembersReferralBonusConflictException('Self-referral is not allowed');
  }

  // OPS-08: Block cross-referrer and whitespace/case-normalized duplicate claims for the same referred student.
  const dupRows = (await manager.query(
    `SELECT 1 AS ok FROM public.admin_referrals r
      WHERE r.library_id = $1::uuid AND r.deleted_at IS NULL
        AND EXISTS (
          SELECT 1 FROM jsonb_array_elements_text(COALESCE(r.referred_member_names, '[]'::jsonb)) AS nm
           WHERE REGEXP_REPLACE(LOWER(BTRIM(nm)), '\\s+', ' ', 'g') = REGEXP_REPLACE(LOWER(BTRIM($2)), '\\s+', ' ', 'g')
        )
      LIMIT 1`,
    [libraryId, canonicalReferredName],
  )) as Array<{ ok: number }>;
  if (dupRows.length > 0) {
    throw new ManagerMembersReferralBonusConflictException('This referred member has already been claimed under a referral bonus');
  }

  return { referrerId: member.id, branchId: member.branch_id, currency: member.currency || 'INR', referredName: canonicalReferredName };
}

export async function postReferralVoucherJournal(
  manager: EntityManager,
  input: {
    readonly libraryId: string;
    readonly branchId: string;
    readonly voucherId: string;
    readonly amountMinor: bigint;
    readonly currency: string;
    readonly entryDate: string;
    readonly mode?: ReferralVoucherDbMode;
    readonly counterAccountOverride?: string;
    readonly reverse?: boolean;
  },
): Promise<void> {
  if (input.amountMinor <= 0n) return;
  const sourceType = input.reverse ? 'REFERRAL_PAYOUT_REVERSAL' : 'REFERRAL_PAYOUT_VOUCHER';
  // OPS-08: Map payout mode to real settlement account instead of generic REFERRAL_VOUCHER_PAYOUT; prefer exact original posted account on reversal.
  const counterAccount =
    input.counterAccountOverride
    || (input.mode === 'CASH_UPI' ? 'CASH_RECEIPTS' : input.mode === 'FEE_ADJUSTMENT' ? 'ACCOUNTS_RECEIVABLE' : 'REFERRAL_VOUCHER_PAYOUT');
  const debitAccount = input.reverse ? counterAccount : 'MEMBER_REFERRAL_LIABILITY';
  const creditAccount = input.reverse ? 'MEMBER_REFERRAL_LIABILITY' : counterAccount;
  await manager.query(
    `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
     VALUES ($1::uuid, $2::uuid, $7::uuid, $10, $8::uuid, $9::date, $3::uuid, $11, 'DEBIT', $4::bigint, $5),
            ($6::uuid, $2::uuid, $7::uuid, $10, $8::uuid, $9::date, $3::uuid, $12, 'CREDIT', $4::bigint, $5)`,
    [
      randomUUID(), input.libraryId, randomUUID(), input.amountMinor.toString(), input.currency,
      randomUUID(), input.branchId, input.voucherId, input.entryDate, sourceType, debitAccount, creditAccount,
    ],
  );
}

export async function reverseVoucherInTx(
  manager: EntityManager,
  input: {
    readonly libraryId: string;
    readonly referralId: string;
    readonly voucherId: string;
    readonly entryDate: string;
    readonly actor: ManagerReferralActorContext;
  },
): Promise<{ branchId: string; amountStr: string }> {
  const refRows = (await manager.query(
    `SELECT id, branch_id, referrer_member_id, currency FROM public.admin_referrals
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
    [input.libraryId, input.referralId],
  )) as Array<{ id: string; branch_id: string; referrer_member_id?: string | null; currency: string }>;
  const ref = refRows[0];
  if (!ref) throw new ManagerMembersReferralBonusNotFoundException('Referral record not found');
  if (input.actor.actorBranchId && ref.branch_id !== input.actor.actorBranchId) {
    throw new ManagerMembersReferralBonusForbiddenException('Cross-branch access denied');
  }
  const vRows = (await manager.query(
    `SELECT id, amount_minor::text, currency, mode::text AS mode FROM public.admin_referral_payout_vouchers
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND referral_id = $3::uuid AND id = $4::uuid AND deleted_at IS NULL FOR UPDATE`,
    [input.libraryId, ref.branch_id, input.referralId, input.voucherId],
  )) as Array<{ id: string; amount_minor: string; currency: string; mode?: string }>;
  const voucher = vRows[0];
  if (!voucher) throw new ManagerMembersReferralBonusNotFoundException('Payout voucher not found');
  const lockedDayRows = (await manager.query(
    `SELECT id FROM public.admin_daily_settlements
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
        AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
    [input.libraryId, ref.branch_id, input.entryDate.slice(0, 10)],
  )) as Array<{ id: string }>;
  if (lockedDayRows.length > 0) {
    throw new ManagerMembersReferralBonusConflictException('Daily settlement for this date is APPROVED and locked; vouchers cannot be reversed.');
  }
  const amountBig = BigInt(voucher.amount_minor || '0');
  await manager.query(
    `UPDATE public.admin_referral_payout_vouchers SET deleted_at = NOW(), revision = revision + 1, updated_at = NOW()
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
    [input.libraryId, ref.branch_id, input.voucherId],
  );
  await manager.query(
    `UPDATE public.admin_referrals
        SET redeemed_minor = GREATEST(0, redeemed_minor - $3::bigint), balance_minor = balance_minor + $3::bigint, revision = revision + 1, updated_at = NOW()
      WHERE library_id = $1::uuid AND branch_id = $4::uuid AND id = $2::uuid AND deleted_at IS NULL`,
    [input.libraryId, input.referralId, amountBig.toString(), ref.branch_id],
  );
  const origLedgerRows = (await manager.query(
    `SELECT account_id FROM public.ledger_entries
      WHERE library_id = $1::uuid AND source_id = $2::uuid
        AND source_type IN ('REFERRAL_VOUCHER', 'REFERRAL_PAYOUT_VOUCHER')
        AND direction = 'CREDIT'
      ORDER BY created_at DESC LIMIT 1`,
    [input.libraryId, input.voucherId],
  )) as Array<{ account_id?: string | null }>;
  const originalCounterAccount = origLedgerRows[0]?.account_id?.trim() || undefined;
  await postReferralVoucherJournal(manager, {
    libraryId: input.libraryId,
    branchId: ref.branch_id,
    voucherId: input.voucherId,
    amountMinor: amountBig,
    currency: voucher.currency || ref.currency || 'INR',
    entryDate: input.entryDate,
    mode: voucher.mode === 'CASH_UPI' || voucher.mode === 'FEE_ADJUSTMENT' ? voucher.mode : undefined,
    counterAccountOverride: originalCounterAccount,
    reverse: true,
  });
  if (voucher.mode === 'FEE_ADJUSTMENT' && ref.referrer_member_id && amountBig > 0n) {
    await manager.query(
      `UPDATE public.admin_members
          SET due_fee_minor = COALESCE(due_fee_minor, 0) + $3::bigint,
              fee_status = 'DUE'::public.admin_members_fee_status_enum,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $4::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [input.libraryId, ref.referrer_member_id, amountBig.toString(), ref.branch_id],
    );
    await manager.query(
      `UPDATE public.manager_member_subscriptions
          SET due_amount_minor = COALESCE(due_amount_minor, 0) + $3::bigint,
              updated_at = NOW()
        WHERE id = (
          SELECT id FROM public.manager_member_subscriptions
           WHERE library_id = $1::uuid AND branch_id = $4::uuid AND member_id = $2::uuid
             AND status::text IN ('ACTIVE', 'EXPIRED') AND deleted_at IS NULL
           ORDER BY end_date DESC, created_at DESC LIMIT 1
        )`,
      [input.libraryId, ref.referrer_member_id, amountBig.toString(), ref.branch_id],
    );
  }
  if (ref.referrer_member_id && amountBig > 0n) {
    const restoredPts = minorToRoundedMajorBigInt(amountBig, voucher.currency || ref.currency || 'INR');
    await manager.query(
      `UPDATE public.admin_members SET referral_points = COALESCE(referral_points, 0) + $3::bigint, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $4::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [input.libraryId, ref.referrer_member_id, restoredPts.toString(), ref.branch_id],
    );
  }
  return { branchId: ref.branch_id, amountStr: amountBig.toString() };
}
