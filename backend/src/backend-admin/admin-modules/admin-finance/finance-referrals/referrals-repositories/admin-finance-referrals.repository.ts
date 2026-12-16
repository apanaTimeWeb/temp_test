// RESPONSIBILITY: Repository for TENANT_DB admin_referrals & admin_referral_vouchers (Rule 7).
// FLOW: AdminFinanceReferralsService -> AdminFinanceReferralsRepository -> PostgreSQL (admin_referrals, ledger_entries, admin_referral_payout_vouchers)

import { randomInt, randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminFinanceReferralDomain,
  AdminFinanceReferralVoucherDomain,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-domain/admin-finance-referrals.domain.js';

interface ReferralSqlRow {
  id: string;
  library_id: string;
  branch_id: string;
  branch_name?: string | null;
  referrer_member_id: string;
  referrer_name?: string | null;
  referrer_code?: string | null;
  referrer_phone?: string | null;
  referred_member_names: string[];
  bonus_earned_minor: string;
  redeemed_minor: string;
  balance_minor: string;
  currency: string;
  latest_voucher_id?: string | null;
  latest_voucher_amount_minor?: string | null;
  latest_voucher_currency?: string | null;
  latest_voucher_mode?: string | null;
  latest_voucher_utr?: string | null;
  latest_voucher_authorized_by?: string | null;
  latest_voucher_notes?: string | null;
  latest_voucher_issued_at?: Date | string | null;
  created_at: Date | string;
}

@Injectable()
export class AdminFinanceReferralsRepository {
  private mapReferralRow(r: ReferralSqlRow): AdminFinanceReferralDomain {
    return {
      id: r.id,
      libraryId: r.library_id,
      branchId: r.branch_id,
      ...(r.branch_name !== undefined ? { branchName: r.branch_name } : {}),
      referrerMemberId: r.referrer_member_id,
      ...(r.referrer_name !== undefined ? { referrerName: r.referrer_name } : {}),
      ...(r.referrer_code !== undefined ? { referrerCode: r.referrer_code } : {}),
      ...(r.referrer_phone !== undefined ? { referrerPhone: r.referrer_phone } : {}),
      referredMemberNames: Array.isArray(r.referred_member_names) ? r.referred_member_names : [],
      bonusEarnedMinor: String(r.bonus_earned_minor),
      redeemedMinor: String(r.redeemed_minor),
      balanceMinor: String(r.balance_minor),
      currency: r.currency,
      ...(r.latest_voucher_id
        ? {
            latestVoucher: {
              id: r.latest_voucher_id,
              amountMinor: String(r.latest_voucher_amount_minor ?? '0'),
              currency: r.latest_voucher_currency ?? r.currency,
              mode: r.latest_voucher_mode ?? 'FEE_ADJUSTMENT',
              utrReference: r.latest_voucher_utr ?? null,
              authorizedBy: r.latest_voucher_authorized_by ?? 'Admin',
              notes: r.latest_voucher_notes ?? null,
              issuedAt:
                r.latest_voucher_issued_at instanceof Date
                  ? r.latest_voucher_issued_at.toISOString()
                  : String(r.latest_voucher_issued_at ?? r.created_at),
            },
          }
        : {}),
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    };
  }

  /**
   * [Scope: TENANT_DB] Lists referral bonus accounts for tenant/branch with pagination, date window & member/voucher hydration.
   */
  async listByLibraryId(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    page = 1,
    limit = 25,
    dateFrom?: string,
    dateTo?: string,
    search?: string,
  ): Promise<{ items: AdminFinanceReferralDomain[]; total: number }> {
    const params: unknown[] = [libraryId];
    let whereSql = ` WHERE ar.library_id = $1::uuid AND ar.deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      whereSql += ` AND ar.branch_id = $${params.length}::uuid`;
    }
    if (dateFrom) {
      params.push(dateFrom);
      whereSql += ` AND ar.created_at::date >= $${params.length}::date`;
    }
    if (dateTo) {
      params.push(dateTo);
      whereSql += ` AND ar.created_at::date <= $${params.length}::date`;
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      whereSql += ` AND (COALESCE(m.name, '') ILIKE $${idx} OR COALESCE(m.member_code, '') ILIKE $${idx} OR ar.referred_member_names::text ILIKE $${idx})`;
    }

    const fromJoinSql = `
       FROM public.admin_referrals ar
       LEFT JOIN public.admin_members m ON m.id = ar.referrer_member_id AND m.library_id = ar.library_id AND m.deleted_at IS NULL
       LEFT JOIN public.branches b ON b.id = ar.branch_id AND b.library_id = ar.library_id AND b.deleted_at IS NULL`;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::text AS total${fromJoinSql}${whereSql}`,
      params,
    )) as Array<{ total: string }>;
    const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

    const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
    const offset = (Math.max(1, Math.trunc(page)) - 1) * safeLimit;
    const dataParams = [...params, safeLimit, offset];
    const limitIdx = dataParams.length - 1;
    const offsetIdx = dataParams.length;

    const rows = (await manager.query(
      `SELECT ar.id::text AS id, ar.library_id::text AS library_id, ar.branch_id::text AS branch_id,
              b.name AS branch_name,
              ar.referrer_member_id::text AS referrer_member_id,
              m.name AS referrer_name, m.member_code AS referrer_code, m.phone AS referrer_phone,
              ar.referred_member_names,
              ar.bonus_earned_minor::text AS bonus_earned_minor, ar.redeemed_minor::text AS redeemed_minor,
              ar.balance_minor::text AS balance_minor, ar.currency,
              lv.id::text AS latest_voucher_id, lv.amount_minor::text AS latest_voucher_amount_minor,
              lv.currency AS latest_voucher_currency, lv.mode::text AS latest_voucher_mode,
              lv.utr_reference AS latest_voucher_utr, lv.authorized_by AS latest_voucher_authorized_by,
              lv.notes AS latest_voucher_notes, lv.created_at AS latest_voucher_issued_at,
              ar.created_at${fromJoinSql}
       LEFT JOIN LATERAL (
         SELECT v.id, v.amount_minor, v.currency, v.mode, v.utr_reference, v.authorized_by, v.notes, v.created_at
         FROM public.admin_referral_payout_vouchers v
         WHERE v.referral_id = ar.id AND v.library_id = ar.library_id AND v.deleted_at IS NULL
         ORDER BY v.created_at DESC
         LIMIT 1
       ) lv ON true${whereSql}
       ORDER BY ar.created_at DESC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      dataParams,
    )) as ReferralSqlRow[];

    return { items: rows.map((r) => this.mapReferralRow(r)), total };
  }

  /**
   * [Scope: TENANT_DB] Creates a referral bonus account after verifying member & branch ownership.
   */
  async createReferral(
    manager: EntityManager,
    input: { libraryId: string; branchId: string; referrerMemberId: string; referredMemberNames: string[]; bonusEarnedMinor: number; currency: string },
  ): Promise<AdminFinanceReferralDomain | null> {
    const memberCheck = (await manager.query(
      `SELECT id::text AS id FROM public.admin_members
       WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL LIMIT 1`,
      [input.libraryId, input.branchId, input.referrerMemberId],
    )) as Array<{ id: string }>;
    if (!memberCheck[0]) return null;

    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_referrals
        (id, library_id, branch_id, referrer_member_id, referred_member_names, bonus_earned_minor, redeemed_minor, balance_minor, currency, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::jsonb, $6::bigint, 0, $6::bigint, $7, 0)
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                 (SELECT name FROM public.branches WHERE id = admin_referrals.branch_id AND library_id = admin_referrals.library_id AND deleted_at IS NULL LIMIT 1) AS branch_name,
                 referrer_member_id::text AS referrer_member_id,
                 (SELECT name FROM public.admin_members WHERE id = admin_referrals.referrer_member_id AND library_id = admin_referrals.library_id AND deleted_at IS NULL LIMIT 1) AS referrer_name,
                 (SELECT member_code FROM public.admin_members WHERE id = admin_referrals.referrer_member_id AND library_id = admin_referrals.library_id AND deleted_at IS NULL LIMIT 1) AS referrer_code,
                 (SELECT phone FROM public.admin_members WHERE id = admin_referrals.referrer_member_id AND library_id = admin_referrals.library_id AND deleted_at IS NULL LIMIT 1) AS referrer_phone,
                 referred_member_names,
                 bonus_earned_minor::text AS bonus_earned_minor, redeemed_minor::text AS redeemed_minor,
                 balance_minor::text AS balance_minor, currency, created_at`,
      [randomUUID(), input.libraryId, input.branchId, input.referrerMemberId, JSON.stringify(input.referredMemberNames), String(input.bonusEarnedMinor), input.currency],
    )) as ReferralSqlRow[];
    if (!rows[0]) throw new InternalServerErrorException('REFERRAL_INSERT_EMPTY_RESULT');
    const r = rows[0];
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
    }
    return this.mapReferralRow(r);
  }

  /**
   * [Scope: TENANT_DB] Atomically debits referral balance and issues a payout voucher.
   */
  async issueVoucher(
    manager: EntityManager,
    libraryId: string,
    referralId: string,
    input: { amountMinor: number; mode: string; utrReference: string | null; authorizedBy: string; notes: string | null },
    branchId?: string,
  ): Promise<AdminFinanceReferralVoucherDomain | null> {
    const debited = extractReturningRows(await manager.query(
      `UPDATE public.admin_referrals
       SET redeemed_minor = redeemed_minor + $3::bigint,
           balance_minor = balance_minor - $3::bigint,
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($4::uuid IS NULL OR branch_id = $4::uuid) AND balance_minor >= $3::bigint AND deleted_at IS NULL
       RETURNING currency, branch_id::text AS branch_id`,
      [libraryId, referralId, String(input.amountMinor), branchId ?? null],
    )) as Array<{ currency: string; branch_id: string }>;
    if (!debited[0]) return null;

    const rows = (await manager.query(
      `INSERT INTO public.admin_referral_payout_vouchers
        (id, library_id, branch_id, referral_id, amount_minor, currency, mode, utr_reference, authorized_by, notes, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::bigint, $6, $7, $8, $9, $10, 0)
       RETURNING id::text AS id, branch_id::text AS branch_id, referral_id::text AS referral_id,
                 amount_minor::text AS amount_minor, currency, mode, utr_reference, authorized_by, notes, created_at`,
      [
        randomUUID(),
        libraryId,
        debited[0].branch_id,
        referralId,
        String(input.amountMinor),
        debited[0].currency,
        input.mode,
        input.utrReference,
        input.authorizedBy,
        input.notes,
      ],
    )) as Array<{
      id: string;
      branch_id: string;
      referral_id: string;
      amount_minor: string;
      currency: string;
      mode: string;
      utr_reference: string | null;
      authorized_by: string;
      notes: string | null;
      created_at: Date | string;
    }>;
    if (!rows[0]) throw new InternalServerErrorException('VOUCHER_INSERT_EMPTY_RESULT');
    const v = rows[0];
    if (BigInt(input.amountMinor) > 0n) {
      const journalId = randomUUID();
      await manager.query(
        `INSERT INTO public.ledger_entries
          (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES
          ($1::uuid, $2::uuid, $3::uuid, 'MEMBER_REFERRAL_LIABILITY', 'DEBIT', $4::bigint, $5),
          ($6::uuid, $2::uuid, $3::uuid, 'REFERRAL_VOUCHER_PAYOUT', 'CREDIT', $4::bigint, $5)`,
        [randomUUID(), libraryId, journalId, String(input.amountMinor), v.currency, randomUUID()],
      );
    }
    return {
      id: v.id,
      referralId: v.referral_id,
      branchId: v.branch_id,
      amountMinor: String(v.amount_minor),
      currency: v.currency,
      mode: v.mode,
      utrReference: v.utr_reference,
      authorizedBy: v.authorized_by,
      notes: v.notes,
      issuedAt: v.created_at instanceof Date ? v.created_at.toISOString() : String(v.created_at),
    };
  }
}
