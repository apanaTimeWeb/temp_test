// RESPONSIBILITY: Repository for TENANT_DB admin_referrals & admin_referral_vouchers (Rule 7).
import { Injectable } from '@nestjs/common';
import { randomInt, randomUUID } from 'node:crypto';
import type { EntityManager } from 'typeorm';
import type {
  AdminFinanceReferralDomain,
  AdminFinanceReferralVoucherDomain,
} from '../referrals-domain/admin-finance-referrals.domain.ts';

@Injectable()
export class AdminFinanceReferralsRepository {
  /**
   * [Scope: TENANT_DB] Lists referral bonus accounts for tenant/branch.
   */
  async listByGymId(manager: EntityManager, gymId: string, branchId?: string): Promise<AdminFinanceReferralDomain[]> {
    const rows = (await manager.query(
      `SELECT id::text AS id, gym_id::text AS gym_id, branch_id::text AS branch_id,
              referrer_member_id::text AS referrer_member_id, referred_member_names,
              bonus_earned_minor::text AS bonus_earned_minor, redeemed_minor::text AS redeemed_minor,
              balance_minor::text AS balance_minor, currency, created_at
       FROM public.admin_referrals
       WHERE gym_id = $1::uuid AND ($2::uuid IS NULL OR branch_id = $2::uuid) AND deleted_at IS NULL
       ORDER BY created_at DESC LIMIT 300`,
      [gymId, branchId ?? null],
    )) as Array<{
      id: string; gym_id: string; branch_id: string; referrer_member_id: string;
      referred_member_names: string[]; bonus_earned_minor: string; redeemed_minor: string;
      balance_minor: string; currency: string; created_at: Date | string;
    }>;

    return rows.map((r) => ({
      id: r.id,
      gymId: r.gym_id,
      branchId: r.branch_id,
      referrerMemberId: r.referrer_member_id,
      referredMemberNames: Array.isArray(r.referred_member_names) ? r.referred_member_names : [],
      bonusEarnedMinor: String(r.bonus_earned_minor),
      redeemedMinor: String(r.redeemed_minor),
      balanceMinor: String(r.balance_minor),
      currency: r.currency,
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    }));
  }

  /**
   * [Scope: TENANT_DB] Creates a referral bonus account.
   */
  async createReferral(
    manager: EntityManager,
    input: { gymId: string; branchId: string; referrerMemberId: string; referredMemberNames: string[]; bonusEarnedMinor: number; currency: string },
  ): Promise<AdminFinanceReferralDomain> {
    const rows = (await manager.query(
      `INSERT INTO public.admin_referrals
        (id, gym_id, branch_id, referrer_member_id, referred_member_names, bonus_earned_minor, redeemed_minor, balance_minor, currency, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::jsonb, $6::bigint, 0, $6::bigint, $7, 0)
       RETURNING id::text AS id, gym_id::text AS gym_id, branch_id::text AS branch_id,
                 referrer_member_id::text AS referrer_member_id, referred_member_names,
                 bonus_earned_minor::text AS bonus_earned_minor, redeemed_minor::text AS redeemed_minor,
                 balance_minor::text AS balance_minor, currency, created_at`,
      [randomUUID(), input.gymId, input.branchId, input.referrerMemberId, JSON.stringify(input.referredMemberNames), String(input.bonusEarnedMinor), input.currency],
    )) as Array<{
      id: string; gym_id: string; branch_id: string; referrer_member_id: string;
      referred_member_names: string[]; bonus_earned_minor: string; redeemed_minor: string;
      balance_minor: string; currency: string; created_at: Date | string;
    }>;
    if (!rows[0]) throw new Error('REFERRAL_INSERT_EMPTY_RESULT');
    const r = rows[0];
    return {
      id: r.id,
      gymId: r.gym_id,
      branchId: r.branch_id,
      referrerMemberId: r.referrer_member_id,
      referredMemberNames: Array.isArray(r.referred_member_names) ? r.referred_member_names : [],
      bonusEarnedMinor: String(r.bonus_earned_minor),
      redeemedMinor: String(r.redeemed_minor),
      balanceMinor: String(r.balance_minor),
      currency: r.currency,
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    };
  }

  /**
   * [Scope: TENANT_DB] Atomically debits referral balance and issues a payout voucher.
   */
  async issueVoucher(
    manager: EntityManager,
    gymId: string,
    referralId: string,
    amountMinor: number,
  ): Promise<AdminFinanceReferralVoucherDomain | null> {
    const debited = (await manager.query(
      `UPDATE public.admin_referrals
       SET redeemed_minor = redeemed_minor + $3::bigint,
           balance_minor = balance_minor - $3::bigint,
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE gym_id = $1::uuid AND id = $2::uuid AND balance_minor >= $3::bigint AND deleted_at IS NULL
       RETURNING currency`,
      [gymId, referralId, String(amountMinor)],
    )) as Array<{ currency: string }>;
    if (!debited[0]) return null;

    const voucherCode = `REF-VCH-${randomInt(10000, 99999)}`;
    const rows = (await manager.query(
      `INSERT INTO public.admin_referral_vouchers
        (id, gym_id, referral_id, voucher_code, amount_minor, currency, status, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::bigint, $6, 'ISSUED', 0)
       RETURNING id::text AS id, referral_id::text AS referral_id, voucher_code, amount_minor::text AS amount_minor, currency, status, created_at`,
      [randomUUID(), gymId, referralId, voucherCode, String(amountMinor), debited[0].currency],
    )) as Array<{
      id: string; referral_id: string; voucher_code: string; amount_minor: string;
      currency: string; status: string; created_at: Date | string;
    }>;
    if (!rows[0]) throw new Error('VOUCHER_INSERT_EMPTY_RESULT');
    const v = rows[0];
    return {
      id: v.id,
      referralId: v.referral_id,
      voucherCode: v.voucher_code,
      amountMinor: String(v.amount_minor),
      currency: v.currency,
      status: v.status,
      issuedAt: v.created_at instanceof Date ? v.created_at.toISOString() : String(v.created_at),
    };
  }
}
