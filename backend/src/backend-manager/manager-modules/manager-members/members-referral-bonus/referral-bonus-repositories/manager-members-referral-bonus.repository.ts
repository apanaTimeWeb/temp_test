// RESPONSIBILITY: Transactional write SQL repository with FOR UPDATE, BigInt math, revision+1, audit, and outbox.
// FLOW: ManagerMembersReferralBonusService -> ManagerMembersReferralBonusRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { MANAGER_MEMBERS_REFERRAL_BONUS_EVENTS } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-constants/manager-members-referral-bonus.constants.js';
import {
  ManagerMembersReferralBonusForbiddenException,
  ManagerMembersReferralBonusNotFoundException,
  ManagerMembersReferralBonusValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-exceptions/manager-members-referral-bonus.exceptions.js';
import { minorToRoundedMajorBigInt } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-mappers/manager-members-referral-bonus.mapper.js';
import { recordReferralAuditAndOutbox } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-repositories/manager-members-referral-bonus-audit.helper.js';
import { ManagerMembersReferralBonusReadRepository } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-repositories/manager-members-referral-bonus-read.repository.js';

import type { EntityManager } from 'typeorm';
import type { ManagerReferralBonusDomain } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-domain/manager-members-referral-bonus.domain.js';
import type { ManagerReferralActorContext } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-types/manager-members-referral-bonus.types.js';

/** [Scope: TENANT_DB] manager-members-referral-bonus.repository implementation. */
@Injectable()
export class ManagerMembersReferralBonusRepository extends ManagerMembersReferralBonusReadRepository {
  async createReferralBonus(
    manager: EntityManager,
    libraryId: string,
    input: { readonly referrerMemberId: string; readonly referredMemberName: string; readonly bonusMinor: number },
    actor: ManagerReferralActorContext = {},
  ): Promise<ManagerReferralBonusDomain> {
    const memberRows = (await manager.query(
      `SELECT id, branch_id, currency FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, input.referrerMemberId],
    )) as Array<{ id: string; branch_id: string; currency: string }>;
    const member = memberRows[0];
    if (!member) throw new ManagerMembersReferralBonusNotFoundException('Referrer member not found');
    if (actor.actorBranchId && member.branch_id !== actor.actorBranchId) {
      throw new ManagerMembersReferralBonusForbiddenException('Cross-branch access denied');
    }

    const id = randomUUID();
    const bonusStr = BigInt(input.bonusMinor).toString();
    const points = Number(minorToRoundedMajorBigInt(bonusStr));
    await manager.query(
      `INSERT INTO public.admin_referrals (
         id, library_id, branch_id, referrer_member_id, referred_member_names,
         bonus_earned_minor, redeemed_minor, balance_minor, currency
       ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::jsonb, $6::bigint, 0, $6::bigint, $7)`,
      [id, libraryId, member.branch_id, member.id, JSON.stringify([input.referredMemberName]), bonusStr, member.currency || 'INR'],
    );
    await manager.query(
      `UPDATE public.admin_members
          SET referral_points = COALESCE(referral_points, 0) + $3, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $4::uuid AND deleted_at IS NULL`,
      [libraryId, member.branch_id, points, member.id],
    );
    if (BigInt(bonusStr) > 0n) {
      const entryDate = await this.resolveTenantBusinessDate(manager, libraryId);
      await manager.query(
        `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES ($1::uuid, $2::uuid, $7::uuid, 'REFERRAL_BONUS', $8::uuid, $9::date, $3::uuid, 'REFERRAL_PROMOTION_EXPENSE', 'DEBIT', $4::bigint, $5),
                ($6::uuid, $2::uuid, $7::uuid, 'REFERRAL_BONUS', $8::uuid, $9::date, $3::uuid, 'MEMBER_REFERRAL_LIABILITY', 'CREDIT', $4::bigint, $5)`,
        [randomUUID(), libraryId, randomUUID(), bonusStr, member.currency || 'INR', randomUUID(), member.branch_id, id, entryDate],
      );
    }
    await recordReferralAuditAndOutbox(manager, {
      actor, libraryId, resourceId: id, operation: 'REFERRAL_BONUS_CREATED', detail: 'Referral bonus entry created',
      oldValue: {}, newValue: { branchId: member.branch_id, referrerMemberId: member.id, bonusMinor: bonusStr, pointsAdded: points },
      outboxEvents: [
        { eventType: MANAGER_MEMBERS_REFERRAL_BONUS_EVENTS.CREATED, aggregateId: id, payload: { referralId: id, branchId: member.branch_id, referrerMemberId: member.id, bonusMinor: bonusStr } },
        { eventType: MANAGER_MEMBERS_REFERRAL_BONUS_EVENTS.MEMBER_UPDATED, aggregateId: member.id, payload: { memberId: member.id, branchId: member.branch_id, referralPointsDelta: points } },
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
    const rows = (await manager.query(
      `SELECT id, branch_id, redeemed_minor::text, balance_minor::text, currency
         FROM public.admin_referrals
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, referralId],
    )) as Array<{ id: string; branch_id: string; redeemed_minor: string; balance_minor: string; currency: string }>;
    const ref = rows[0];
    if (!ref) throw new ManagerMembersReferralBonusNotFoundException('Referral record not found');
    if (actor.actorBranchId && ref.branch_id !== actor.actorBranchId) {
      throw new ManagerMembersReferralBonusForbiddenException('Cross-branch access denied');
    }

    const currentBalance = BigInt(ref.balance_minor || '0');
    if (currentBalance <= 0n) {
      throw new ManagerMembersReferralBonusValidationException('Referral balance is already zero');
    }
    const redeemBig = input.redeemAmountMinor !== undefined ? BigInt(input.redeemAmountMinor) : currentBalance;
    if (redeemBig > currentBalance) {
      throw new ManagerMembersReferralBonusValidationException('Redeem amount exceeds available referral balance');
    }

    await manager.query(
      `UPDATE public.admin_referrals
          SET redeemed_minor = redeemed_minor + $3::bigint,
              balance_minor = balance_minor - $3::bigint,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $4::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, referralId, redeemBig.toString(), ref.branch_id],
    );

    const rawMethod = (input.method ?? '').trim().toUpperCase();
    const dbMode = rawMethod === 'CASH_UPI' || rawMethod.includes('UPI') || rawMethod.includes('CASH') ? 'CASH_UPI' : 'FEE_ADJUSTMENT';
    const voucherId = randomUUID();
    await manager.query(
      `INSERT INTO public.admin_referral_payout_vouchers (
         id, library_id, branch_id, referral_id, amount_minor, currency, mode, authorized_by, notes
       ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::bigint, $6, $7::public.admin_referral_payout_vouchers_mode_enum, $8, $9)`,
      [voucherId, libraryId, ref.branch_id, referralId, redeemBig.toString(), ref.currency || 'INR', dbMode, actor.actorId ?? 'Manager', input.notes ?? 'Approved by Branch Manager'],
    );
    await recordReferralAuditAndOutbox(manager, {
      actor, libraryId, resourceId: referralId, operation: 'REFERRAL_BONUS_APPROVED', detail: 'Referral payout voucher issued',
      oldValue: { balanceMinor: currentBalance.toString() },
      newValue: { voucherId, branchId: ref.branch_id, redeemedAmountMinor: redeemBig.toString(), mode: dbMode },
      outboxEvents: [{
        eventType: MANAGER_MEMBERS_REFERRAL_BONUS_EVENTS.VOUCHER_ISSUED, aggregateId: voucherId,
        payload: { voucherId, referralId, branchId: ref.branch_id, amountMinor: redeemBig.toString(), mode: dbMode },
      }],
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
         FROM public.admin_referrals r
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, referralId],
    )) as Array<{ id: string; branch_id: string; referrer_member_id?: string | null; bonus_text?: string; redeemed_text?: string; currency?: string; has_vouchers?: boolean }>;
    const ref = rows[0];
    if (!ref) throw new ManagerMembersReferralBonusNotFoundException('Referral record not found');
    if (actor.actorBranchId && ref.branch_id !== actor.actorBranchId) {
      throw new ManagerMembersReferralBonusForbiddenException('Cross-branch access denied');
    }
    const bonusBig = BigInt(ref.bonus_text ?? '0');
    const redeemedBig = BigInt(ref.redeemed_text ?? '0');
    if (redeemedBig > 0n || Boolean(ref.has_vouchers)) {
      throw new ManagerMembersReferralBonusValidationException('Cannot delete a referral bonus with redeemed payout vouchers');
    }
    if (bonusBig > 0n) {
      const entryDate = await this.resolveTenantBusinessDate(manager, libraryId);
      await manager.query(
        `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES ($1::uuid, $2::uuid, $7::uuid, 'REFERRAL_BONUS_REVERSAL', $8::uuid, $9::date, $3::uuid, 'MEMBER_REFERRAL_LIABILITY', 'DEBIT', $4::bigint, $5),
                ($6::uuid, $2::uuid, $7::uuid, 'REFERRAL_BONUS_REVERSAL', $8::uuid, $9::date, $3::uuid, 'REFERRAL_PROMOTION_EXPENSE', 'CREDIT', $4::bigint, $5)`,
        [randomUUID(), libraryId, randomUUID(), bonusBig.toString(), ref.currency || 'INR', randomUUID(), ref.branch_id, referralId, entryDate],
      );
      if (ref.referrer_member_id) {
        const pts = minorToRoundedMajorBigInt(bonusBig);
        await manager.query(
          `UPDATE public.admin_members SET referral_points = GREATEST(0, COALESCE(referral_points, 0) - $3::bigint), revision = revision + 1, updated_at = NOW()
            WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
          [libraryId, ref.referrer_member_id, pts.toString()],
        );
      }
    }

    await manager.query(
      `UPDATE public.admin_referral_payout_vouchers
          SET deleted_at = NOW(), revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND referral_id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, ref.branch_id, referralId],
    );
    await manager.query(
      `UPDATE public.admin_referrals
          SET deleted_at = NOW(), revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, ref.branch_id, referralId],
    );
    await recordReferralAuditAndOutbox(manager, {
      actor, libraryId, resourceId: referralId, operation: 'REFERRAL_BONUS_DELETED', detail: 'Referral bonus soft-deleted',
      oldValue: { branchId: ref.branch_id }, newValue: { deleted: true },
      outboxEvents: [{
        eventType: MANAGER_MEMBERS_REFERRAL_BONUS_EVENTS.DELETED, aggregateId: referralId,
        payload: { referralId, branchId: ref.branch_id },
      }],
    });
    return { id: referralId, deleted: true };
  }
}
