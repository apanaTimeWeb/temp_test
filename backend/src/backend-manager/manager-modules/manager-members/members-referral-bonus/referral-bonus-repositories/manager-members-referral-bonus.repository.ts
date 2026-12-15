// RESPONSIBILITY: Parameterized SQL repository for manager referral bonus ledger (admin_referrals + admin_referral_payout_vouchers).
// FLOW: ManagerMembersReferralBonusService -> ManagerMembersReferralBonusRepository -> PostgreSQL (admin_referral_payout_vouchers, admin_referrals, admin_members)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  ManagerMembersReferralBonusNotFoundException,
  ManagerMembersReferralBonusValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-exceptions/manager-members-referral-bonus.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { ManagerReferralBonusDomain } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-domain/manager-members-referral-bonus.domain.js';
import type {
  ApproveManagerReferralBonusDto,
  CreateManagerReferralBonusDto,
  ManagerReferralBonusListQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-dto/manager-members-referral-bonus.dto.js';

interface ReferralRow {
  id: string;
  branch_id: string;
  referrer_member_id: string;
  referrer_name: string;
  referred_member_names: string[];
  bonus_earned_minor: string;
  redeemed_minor: string;
  balance_minor: string;
  currency: string;
  created_at: string;
  latest_mode: string | null;
  latest_notes: string | null;
}

/**
 * [Scope: TENANT_DB] manager-members-referral-bonus.repository implementation.
 */
@Injectable()
export class ManagerMembersReferralBonusRepository {
  private mapRow(row: ReferralRow): ManagerReferralBonusDomain {
    const bonusMinor = Number(row.bonus_earned_minor);
    const redeemedMinor = Number(row.redeemed_minor);
    const balanceMinor = Number(row.balance_minor);
    const isRenewalAdjusted =
      typeof row.latest_notes === 'string' && row.latest_notes.toLowerCase().includes('renewal');
    const status =
      redeemedMinor > 0
        ? isRenewalAdjusted
          ? 'Adjusted in Renewal'
          : balanceMinor === 0
            ? 'Credited'
            : 'Partial'
        : 'Pending';
    const rupees = Math.round(bonusMinor / 100);
    const formattedBonus =
      row.currency === 'INR'
        ? `₹${rupees.toLocaleString('en-IN')}`
        : `${row.currency} ${rupees}`;
    const displayMethod = row.latest_mode === 'CASH_UPI' ? 'UPI Cash' : 'Fee Discount';

    return {
      id: row.id,
      branchId: row.branch_id,
      referrerMemberId: row.referrer_member_id,
      referrer: row.referrer_name,
      referred: Array.isArray(row.referred_member_names) ? row.referred_member_names.join(', ') : '',
      date: row.created_at.slice(0, 10),
      status,
      bonus: formattedBonus,
      bonusMinor,
      redeemedMinor,
      balanceMinor,
      currency: row.currency,
      method: displayMethod,
    };
  }

  private buildWhere(
    libraryId: string,
    query: ManagerReferralBonusListQueryDto,
  ): { where: string; params: unknown[] } {
    const params: unknown[] = [libraryId];
    let where = `r.library_id = $1::uuid AND r.deleted_at IS NULL`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND r.branch_id = $${params.length}::uuid`;
    }
    return { where, params };
  }

  async listReferrals(
    manager: EntityManager,
    libraryId: string,
    query: ManagerReferralBonusListQueryDto,
  ): Promise<{ items: ManagerReferralBonusDomain[]; total: number; page: number; limit: number }> {
    const { where, params } = this.buildWhere(libraryId, query);
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 25)));
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
         FROM public.admin_referrals r
         JOIN public.admin_members m
           ON m.id = r.referrer_member_id
          AND m.library_id = r.library_id
          AND m.deleted_at IS NULL
        WHERE ${where}`,
      params,
    )) as Array<{ total: number }>;

    const rows = (await manager.query(
      `SELECT
        r.id, r.branch_id, r.referrer_member_id, m.name AS referrer_name,
        r.referred_member_names, r.bonus_earned_minor::text,
        r.redeemed_minor::text, r.balance_minor::text, r.currency, r.created_at::text,
        (SELECT v.mode FROM public.admin_referral_payout_vouchers v
          WHERE v.library_id = r.library_id AND v.referral_id = r.id AND v.deleted_at IS NULL
          ORDER BY v.created_at DESC LIMIT 1) AS latest_mode,
        (SELECT v.notes FROM public.admin_referral_payout_vouchers v
          WHERE v.library_id = r.library_id AND v.referral_id = r.id AND v.deleted_at IS NULL
          ORDER BY v.created_at DESC LIMIT 1) AS latest_notes
       FROM public.admin_referrals r
       JOIN public.admin_members m
         ON m.id = r.referrer_member_id
        AND m.library_id = r.library_id
        AND m.deleted_at IS NULL
      WHERE ${where}
      ORDER BY r.created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )) as ReferralRow[];

    return { items: rows.map((r) => this.mapRow(r)), total: countRows[0]?.total ?? 0, page, limit };
  }

  async listReferralsForExport(
    manager: EntityManager,
    libraryId: string,
    query: ManagerReferralBonusListQueryDto,
  ): Promise<ManagerReferralBonusDomain[]> {
    const { where, params } = this.buildWhere(libraryId, query);
    const rows = (await manager.query(
      `SELECT
        r.id, r.branch_id, r.referrer_member_id, m.name AS referrer_name,
        r.referred_member_names, r.bonus_earned_minor::text,
        r.redeemed_minor::text, r.balance_minor::text, r.currency, r.created_at::text,
        (SELECT v.mode FROM public.admin_referral_payout_vouchers v
          WHERE v.library_id = r.library_id AND v.referral_id = r.id AND v.deleted_at IS NULL
          ORDER BY v.created_at DESC LIMIT 1) AS latest_mode,
        (SELECT v.notes FROM public.admin_referral_payout_vouchers v
          WHERE v.library_id = r.library_id AND v.referral_id = r.id AND v.deleted_at IS NULL
          ORDER BY v.created_at DESC LIMIT 1) AS latest_notes
       FROM public.admin_referrals r
       JOIN public.admin_members m
         ON m.id = r.referrer_member_id
        AND m.library_id = r.library_id
        AND m.deleted_at IS NULL
      WHERE ${where}
      ORDER BY r.created_at DESC
      LIMIT 5000`,
      params,
    )) as ReferralRow[];

    return rows.map((r) => this.mapRow(r));
  }

  private async getById(
    manager: EntityManager,
    libraryId: string,
    referralId: string,
  ): Promise<ManagerReferralBonusDomain> {
    const rows = (await manager.query(
      `SELECT
        r.id, r.branch_id, r.referrer_member_id, m.name AS referrer_name,
        r.referred_member_names, r.bonus_earned_minor::text,
        r.redeemed_minor::text, r.balance_minor::text, r.currency, r.created_at::text,
        (SELECT v.mode FROM public.admin_referral_payout_vouchers v
          WHERE v.library_id = r.library_id AND v.referral_id = r.id AND v.deleted_at IS NULL
          ORDER BY v.created_at DESC LIMIT 1) AS latest_mode,
        (SELECT v.notes FROM public.admin_referral_payout_vouchers v
          WHERE v.library_id = r.library_id AND v.referral_id = r.id AND v.deleted_at IS NULL
          ORDER BY v.created_at DESC LIMIT 1) AS latest_notes
       FROM public.admin_referrals r
       JOIN public.admin_members m
         ON m.id = r.referrer_member_id
        AND m.library_id = r.library_id
        AND m.deleted_at IS NULL
      WHERE r.library_id = $1::uuid AND r.id = $2::uuid AND r.deleted_at IS NULL
      LIMIT 1`,
      [libraryId, referralId],
    )) as ReferralRow[];

    if (!rows[0]) throw new ManagerMembersReferralBonusNotFoundException('Referral record not found');
    return this.mapRow(rows[0]);
  }

  async createReferralBonus(
    manager: EntityManager,
    libraryId: string,
    dto: CreateManagerReferralBonusDto,
  ): Promise<ManagerReferralBonusDomain> {
    const memberRows = (await manager.query(
      `SELECT id, branch_id, currency FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, dto.referrerMemberId],
    )) as Array<{ id: string; branch_id: string; currency: string }>;

    const member = memberRows[0];
    if (!member) throw new ManagerMembersReferralBonusNotFoundException('Referrer member not found');

    const id = randomUUID();
    await manager.query(
      `INSERT INTO public.admin_referrals (
        id, library_id, branch_id, referrer_member_id, referred_member_names,
        bonus_earned_minor, redeemed_minor, balance_minor, currency
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::jsonb, $6::bigint, 0, $6::bigint, $7)`,
      [
        id,
        libraryId,
        member.branch_id,
        member.id,
        JSON.stringify([dto.referredMemberName.trim()]),
        dto.bonusMinor,
        member.currency || 'INR',
      ],
    );

    await manager.query(
      `UPDATE public.admin_members
          SET referral_points = COALESCE(referral_points, 0) + $3, updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, member.id, Math.round(dto.bonusMinor / 100)],
    );

    return this.getById(manager, libraryId, id);
  }

  async approveReferralBonus(
    manager: EntityManager,
    libraryId: string,
    referralId: string,
    dto: ApproveManagerReferralBonusDto,
  ): Promise<ManagerReferralBonusDomain> {
    const rows = (await manager.query(
      `SELECT id, branch_id, redeemed_minor::text, balance_minor::text, currency
         FROM public.admin_referrals
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, referralId],
    )) as Array<{
      id: string;
      branch_id: string;
      redeemed_minor: string;
      balance_minor: string;
      currency: string;
    }>;

    const ref = rows[0];
    if (!ref) throw new ManagerMembersReferralBonusNotFoundException('Referral record not found');

    const currentBalance = Number(ref.balance_minor);
    if (currentBalance <= 0) {
      throw new ManagerMembersReferralBonusValidationException('Referral balance is already zero');
    }

    const redeemAmount = dto.redeemAmountMinor ?? currentBalance;
    if (redeemAmount > currentBalance) {
      throw new ManagerMembersReferralBonusValidationException('Redeem amount exceeds available referral balance');
    }

    await manager.query(
      `UPDATE public.admin_referrals
          SET redeemed_minor = redeemed_minor + $3::bigint,
              balance_minor = balance_minor - $3::bigint,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, referralId, redeemAmount],
    );

    const rawMethod = (dto.method ?? '').trim().toUpperCase();
    const dbMode = rawMethod === 'CASH_UPI' || rawMethod.includes('UPI') || rawMethod.includes('CASH')
      ? 'CASH_UPI'
      : 'FEE_ADJUSTMENT';

    await manager.query(
      `INSERT INTO public.admin_referral_payout_vouchers (
        id, library_id, branch_id, referral_id, amount_minor, currency, mode, authorized_by, notes
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::bigint, $6, $7, 'Manager', $8)`,
      [
        randomUUID(),
        libraryId,
        ref.branch_id,
        referralId,
        redeemAmount,
        ref.currency || 'INR',
        dbMode,
        dto.notes?.trim() || 'Approved by Branch Manager',
      ],
    );

    return this.getById(manager, libraryId, referralId);
  }

  async deleteReferralBonus(
    manager: EntityManager,
    libraryId: string,
    referralId: string,
  ): Promise<{ id: string; deleted: boolean }> {
    const rows = (await manager.query(
      `SELECT id
         FROM public.admin_referrals
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, referralId],
    )) as Array<{ id: string }>;

    if (!rows[0]) {
      throw new ManagerMembersReferralBonusNotFoundException('Referral record not found');
    }

    await manager.query(
      `UPDATE public.admin_referral_payout_vouchers
          SET deleted_at = NOW(), updated_at = NOW()
        WHERE library_id = $1::uuid AND referral_id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, referralId],
    );

    await manager.query(
      `UPDATE public.admin_referrals
          SET deleted_at = NOW(), updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, referralId],
    );

    return { id: referralId, deleted: true };
  }

  async listMemberOptions(manager: EntityManager, libraryId: string, branchId?: string) {
    const params: unknown[] = branchId ? [libraryId, branchId] : [libraryId];
    const branchClause = branchId ? ' AND m.branch_id = $2::uuid' : '';
    return (await manager.query(
      `SELECT m.id, m.member_code AS "memberCode", m.name, m.phone, s.seat_code AS "seatCode", m.status
         FROM public.admin_members m
         LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
        WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL${branchClause}
        ORDER BY m.name ASC LIMIT 200`,
      params,
    )) as Array<{ id: string; memberCode: string; name: string; phone: string; seatCode: string | null; status: string }>;
  }
}
