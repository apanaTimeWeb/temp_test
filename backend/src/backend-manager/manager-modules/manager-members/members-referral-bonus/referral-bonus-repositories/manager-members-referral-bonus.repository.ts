// RESPONSIBILITY: Transactional write SQL repository with FOR UPDATE, BigInt math, balanced double-entry journals, reversal, revision+1, audit, and outbox.
// FLOW: ManagerMembersReferralBonusService -> ManagerMembersReferralBonusRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { MANAGER_MEMBERS_REFERRAL_BONUS_EVENTS } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-constants/manager-members-referral-bonus.constants.js';
import {
  ManagerMembersReferralBonusConflictException,
  ManagerMembersReferralBonusForbiddenException,
  ManagerMembersReferralBonusNotFoundException,
  ManagerMembersReferralBonusValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-exceptions/manager-members-referral-bonus.exceptions.js';
import { minorToRoundedMajorBigInt } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-mappers/manager-members-referral-bonus.mapper.js';
import {
  recordReferralAuditAndOutbox,
  resolveReferralActorDisplayName,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-repositories/manager-members-referral-bonus-audit.helper.js';
import { ManagerMembersReferralBonusReadRepository } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-repositories/manager-members-referral-bonus-read.repository.js';
import {
  postReferralVoucherJournal,
  resolveStrictPayoutMode,
  reverseVoucherInTx,
  validateReferralParticipants,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-repositories/manager-members-referral-bonus-write.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerReferralBonusDomain } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-domain/manager-members-referral-bonus.domain.js';
import type { ManagerReferralActorContext } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-types/manager-members-referral-bonus.types.js';

/** [Scope: TENANT_DB] manager-members-referral-bonus.repository implementation. */
@Injectable()
export class ManagerMembersReferralBonusRepository extends ManagerMembersReferralBonusReadRepository {
  async createReferralBonus(
    manager: EntityManager,
    libraryId: string,
    input: { readonly referrerMemberId: string; readonly referredMemberId?: string; readonly referredMemberName: string; readonly bonusMinor: number; readonly plannedMethod?: string },
    actor: ManagerReferralActorContext = {},
  ): Promise<ManagerReferralBonusDomain> {
    const valid = await validateReferralParticipants(manager, libraryId, input, actor);
    const id = randomUUID();
    const bonusStr = BigInt(input.bonusMinor).toString();
    const points = Number(minorToRoundedMajorBigInt(bonusStr, valid.currency));
    const plannedMethod = input.plannedMethod === 'CASH_UPI' || input.plannedMethod === 'FEE_ADJUSTMENT' ? input.plannedMethod : null;
    await manager.query(
      `INSERT INTO public.admin_referrals (
         id, library_id, branch_id, referrer_member_id, referred_member_names,
         bonus_earned_minor, redeemed_minor, balance_minor, currency, planned_method
       ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::jsonb, $6::bigint, 0, $6::bigint, $7, $8)`,
      [id, libraryId, valid.branchId, valid.referrerId, JSON.stringify([valid.referredName]), bonusStr, valid.currency, plannedMethod],
    );
    await manager.query(
      `UPDATE public.admin_members
          SET referral_points = COALESCE(referral_points, 0) + $3, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $4::uuid AND deleted_at IS NULL`,
      [libraryId, valid.branchId, points, valid.referrerId],
    );
    if (BigInt(bonusStr) > 0n) {
      const entryDate = await this.resolveTenantBusinessDate(manager, libraryId);
      await manager.query(
        `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES ($1::uuid, $2::uuid, $7::uuid, 'REFERRAL_BONUS', $8::uuid, $9::date, $3::uuid, 'REFERRAL_PROMOTION_EXPENSE', 'DEBIT', $4::bigint, $5),
                ($6::uuid, $2::uuid, $7::uuid, 'REFERRAL_BONUS', $8::uuid, $9::date, $3::uuid, 'MEMBER_REFERRAL_LIABILITY', 'CREDIT', $4::bigint, $5)`,
        [randomUUID(), libraryId, randomUUID(), bonusStr, valid.currency, randomUUID(), valid.branchId, id, entryDate],
      );
    }
    await recordReferralAuditAndOutbox(manager, {
      actor, libraryId, resourceId: id, operation: 'REFERRAL_BONUS_CREATED', detail: 'Referral bonus entry created',
      oldValue: {}, newValue: { branchId: valid.branchId, referrerMemberId: valid.referrerId, bonusMinor: bonusStr, pointsAdded: points },
      outboxEvents: [
        { eventType: MANAGER_MEMBERS_REFERRAL_BONUS_EVENTS.CREATED, aggregateId: id, payload: { referralId: id, branchId: valid.branchId, referrerMemberId: valid.referrerId, bonusMinor: bonusStr } },
        { eventType: MANAGER_MEMBERS_REFERRAL_BONUS_EVENTS.MEMBER_UPDATED, aggregateId: valid.referrerId, payload: { memberId: valid.referrerId, branchId: valid.branchId, referralPointsDelta: points } },
      ],
    });
    return this.getById(manager, libraryId, id);
  }

  async approveReferralBonus(
    manager: EntityManager,
    libraryId: string,
    referralId: string,
    input: { readonly redeemAmountMinor?: number; readonly method?: string; readonly notes?: string },
    actor: ManagerReferralActorContext = {},
  ): Promise<ManagerReferralBonusDomain> {
    const dbMode = resolveStrictPayoutMode(input.method);
    const rows = (await manager.query(
      `SELECT id, branch_id, referrer_member_id, redeemed_minor::text, balance_minor::text, currency
         FROM public.admin_referrals
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, referralId],
    )) as Array<{ id: string; branch_id: string; referrer_member_id?: string | null; redeemed_minor: string; balance_minor: string; currency: string }>;
    const ref = rows[0];
    if (!ref) throw new ManagerMembersReferralBonusNotFoundException('Referral record not found');
    if (actor.actorBranchId && ref.branch_id !== actor.actorBranchId) {
      throw new ManagerMembersReferralBonusForbiddenException('Cross-branch access denied');
    }
    const currentBalance = BigInt(ref.balance_minor || '0');
    if (currentBalance <= 0n) throw new ManagerMembersReferralBonusConflictException('Referral balance is already zero');
    const redeemBig = input.redeemAmountMinor !== undefined ? BigInt(input.redeemAmountMinor) : currentBalance;
    if (redeemBig <= 0n || redeemBig > currentBalance) {
      throw new ManagerMembersReferralBonusValidationException('Redeem amount exceeds available referral balance');
    }

    const voucherId = randomUUID();
    const currency = ref.currency || 'INR';
    const entryDate = await this.resolveTenantBusinessDate(manager, libraryId);
    const lockedApproveDay = (await manager.query(
      `SELECT id FROM public.admin_daily_settlements
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
          AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
      [libraryId, ref.branch_id, entryDate.slice(0, 10)],
    )) as Array<{ id: string }>;
    if (lockedApproveDay.length > 0) {
      throw new ManagerMembersReferralBonusConflictException('Daily settlement for this date is APPROVED and locked; vouchers cannot be issued.');
    }
    if (dbMode === 'FEE_ADJUSTMENT' && ref.referrer_member_id && redeemBig > 0n) {
      const mDueRows = (await manager.query(
        `SELECT COALESCE(due_fee_minor, 0)::text AS due_fee_minor, currency
           FROM public.admin_members
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL
          FOR UPDATE`,
        [libraryId, ref.branch_id, ref.referrer_member_id],
      )) as Array<{ due_fee_minor?: string | null; currency?: string | null }>;
      if (mDueRows[0]?.currency && mDueRows[0].currency.toUpperCase() !== currency.toUpperCase()) {
        throw new ManagerMembersReferralBonusConflictException('Member currency does not match referral voucher currency');
      }
      const mDueBig = BigInt(mDueRows[0]?.due_fee_minor ?? '0');
      if (redeemBig > mDueBig) {
        throw new ManagerMembersReferralBonusConflictException('Fee adjustment voucher exceeds member pending due balance');
      }
      await manager.query(
        `UPDATE public.admin_members
            SET due_fee_minor = GREATEST(0, COALESCE(due_fee_minor, 0) - $3::bigint),
                fee_status = (CASE WHEN GREATEST(0, COALESCE(due_fee_minor, 0) - $3::bigint) = 0 THEN 'PAID' ELSE 'DUE' END)::public.admin_members_fee_status_enum,
                revision = revision + 1, updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $4::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, ref.referrer_member_id, redeemBig.toString(), ref.branch_id],
      );
      await manager.query(
        `UPDATE public.manager_member_subscriptions
            SET due_amount_minor = GREATEST(0, COALESCE(due_amount_minor, 0) - $3::bigint),
                updated_at = NOW()
          WHERE id = (
            SELECT id FROM public.manager_member_subscriptions
             WHERE library_id = $1::uuid AND branch_id = $4::uuid AND member_id = $2::uuid
               AND status::text IN ('ACTIVE', 'EXPIRED') AND deleted_at IS NULL
             ORDER BY end_date DESC, created_at DESC LIMIT 1
          )`,
        [libraryId, ref.referrer_member_id, redeemBig.toString(), ref.branch_id],
      );
    }
    await manager.query(
      `UPDATE public.admin_referrals
          SET redeemed_minor = redeemed_minor + $3::bigint, balance_minor = balance_minor - $3::bigint, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $4::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, referralId, redeemBig.toString(), ref.branch_id],
    );
    const authorizedBy = await resolveReferralActorDisplayName(manager, libraryId, actor.actorId);
    await manager.query(
      `INSERT INTO public.admin_referral_payout_vouchers (id, library_id, branch_id, referral_id, amount_minor, currency, mode, authorized_by, notes)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::bigint, $6, $7::public.admin_referral_payout_vouchers_mode_enum, $8, $9)`,
      [voucherId, libraryId, ref.branch_id, referralId, redeemBig.toString(), currency, dbMode, authorizedBy, input.notes ?? 'Approved by Branch Manager'],
    );
    await postReferralVoucherJournal(manager, { libraryId, branchId: ref.branch_id, voucherId, amountMinor: redeemBig, currency, entryDate, mode: dbMode });
    if (ref.referrer_member_id) {
      const redeemedPts = minorToRoundedMajorBigInt(redeemBig, currency);
      await manager.query(
        `UPDATE public.admin_members SET referral_points = GREATEST(0, COALESCE(referral_points, 0) - $3::bigint), revision = revision + 1, updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $4::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, ref.referrer_member_id, redeemedPts.toString(), ref.branch_id],
      );
    }

    await recordReferralAuditAndOutbox(manager, {
      actor, libraryId, resourceId: referralId, operation: 'REFERRAL_BONUS_APPROVED', detail: 'Referral payout voucher issued',
      oldValue: { balanceMinor: currentBalance.toString() },
      newValue: { voucherId, branchId: ref.branch_id, redeemedAmountMinor: redeemBig.toString(), mode: dbMode },
      outboxEvents: [{ eventType: MANAGER_MEMBERS_REFERRAL_BONUS_EVENTS.VOUCHER_ISSUED, aggregateId: voucherId, payload: { voucherId, referralId, branchId: ref.branch_id, amountMinor: redeemBig.toString(), mode: dbMode } }],
    });
    return this.getById(manager, libraryId, referralId);
  }

  async reverseReferralVoucher(
    manager: EntityManager,
    libraryId: string,
    referralId: string,
    voucherId: string,
    reason: string | undefined,
    actor: ManagerReferralActorContext = {},
  ): Promise<ManagerReferralBonusDomain> {
    const entryDate = await this.resolveTenantBusinessDate(manager, libraryId);
    const { branchId, amountStr } = await reverseVoucherInTx(manager, { libraryId, referralId, voucherId, entryDate, actor });
    await recordReferralAuditAndOutbox(manager, {
      actor, libraryId, resourceId: referralId, operation: 'REFERRAL_VOUCHER_REVERSED', detail: reason ?? 'Referral payout voucher reversed',
      oldValue: { voucherId, amountMinor: amountStr }, newValue: { reversed: true },
      outboxEvents: [{ eventType: MANAGER_MEMBERS_REFERRAL_BONUS_EVENTS.DELETED, aggregateId: voucherId, payload: { action: 'VOUCHER_REVERSED', voucherId, referralId, branchId, amountMinor: amountStr } }],
    });
    return this.getById(manager, libraryId, referralId);
  }

  async deleteReferralBonus(
    manager: EntityManager,
    libraryId: string,
    referralId: string,
    actor: ManagerReferralActorContext = {},
  ): Promise<{ id: string; deleted: boolean }> {
    const rows = (await manager.query(
      `SELECT id, branch_id, referrer_member_id, COALESCE(bonus_earned_minor, 0)::bigint::text AS bonus_text, COALESCE(redeemed_minor, 0)::bigint::text AS redeemed_text, currency,
              EXISTS (SELECT 1 FROM public.admin_referral_payout_vouchers v WHERE v.library_id = r.library_id AND v.referral_id = r.id AND v.deleted_at IS NULL) AS has_vouchers
         FROM public.admin_referrals r WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, referralId],
    )) as Array<{ id: string; branch_id: string; referrer_member_id?: string | null; bonus_text?: string; redeemed_text?: string; currency?: string; has_vouchers?: boolean }>;
    const ref = rows[0];
    if (!ref) throw new ManagerMembersReferralBonusNotFoundException('Referral record not found');
    if (actor.actorBranchId && ref.branch_id !== actor.actorBranchId) throw new ManagerMembersReferralBonusForbiddenException('Cross-branch access denied');
    const bonusBig = BigInt(ref.bonus_text ?? '0');
    const redeemedBig = BigInt(ref.redeemed_text ?? '0');
    if (redeemedBig > 0n || Boolean(ref.has_vouchers)) throw new ManagerMembersReferralBonusValidationException('Cannot delete a referral bonus with redeemed payout vouchers');
    if (bonusBig > 0n) {
      const entryDate = await this.resolveTenantBusinessDate(manager, libraryId);
      const lockedDelDay = (await manager.query(
        `SELECT id FROM public.admin_daily_settlements
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
            AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
        [libraryId, ref.branch_id, entryDate.slice(0, 10)],
      )) as Array<{ id: string }>;
      if (lockedDelDay.length > 0) {
        throw new ManagerMembersReferralBonusConflictException('Daily settlement for this date is APPROVED and locked; referral bonuses cannot be deleted.');
      }
      await manager.query(
        `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES ($1::uuid, $2::uuid, $7::uuid, 'REFERRAL_BONUS_REVERSAL', $8::uuid, $9::date, $3::uuid, 'MEMBER_REFERRAL_LIABILITY', 'DEBIT', $4::bigint, $5),
                ($6::uuid, $2::uuid, $7::uuid, 'REFERRAL_BONUS_REVERSAL', $8::uuid, $9::date, $3::uuid, 'REFERRAL_PROMOTION_EXPENSE', 'CREDIT', $4::bigint, $5)`,
        [randomUUID(), libraryId, randomUUID(), bonusBig.toString(), ref.currency || 'INR', randomUUID(), ref.branch_id, referralId, entryDate],
      );
      if (ref.referrer_member_id) {
        const pts = minorToRoundedMajorBigInt(bonusBig, ref.currency || 'INR');
        await manager.query(
          `UPDATE public.admin_members SET referral_points = GREATEST(0, COALESCE(referral_points, 0) - $3::bigint), revision = revision + 1, updated_at = NOW()
            WHERE library_id = $1::uuid AND branch_id = $4::uuid AND id = $2::uuid AND deleted_at IS NULL`,
          [libraryId, ref.referrer_member_id, pts.toString(), ref.branch_id],
        );
      }
    }
    await manager.query(
      `UPDATE public.admin_referrals SET deleted_at = NOW(), revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, ref.branch_id, referralId],
    );
    await recordReferralAuditAndOutbox(manager, {
      actor, libraryId, resourceId: referralId, operation: 'REFERRAL_BONUS_DELETED', detail: 'Referral bonus soft-deleted',
      oldValue: { branchId: ref.branch_id }, newValue: { deleted: true },
      outboxEvents: [{ eventType: MANAGER_MEMBERS_REFERRAL_BONUS_EVENTS.DELETED, aggregateId: referralId, payload: { referralId, branchId: ref.branch_id } }],
    });
    return { id: referralId, deleted: true };
  }
}
