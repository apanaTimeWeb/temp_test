// RESPONSIBILITY: Parameterized tenant-timezone-aware read SQL queries for finance referrals.
// FLOW: AdminFinanceReferralsRepository -> read.repository.ts -> PostgreSQL

import { ADMIN_FINANCE_REFERRALS_DEFAULT_TIMEZONE } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-constants/admin-finance-referrals.constants.js';
import {
  escapeReferralsLikePattern,
  mapReferralRow,
  mapVoucherRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-mappers/admin-finance-referrals.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminFinanceReferralDomain,
  AdminFinanceReferralVoucherDomain,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-domain/admin-finance-referrals.domain.js';
import type {
  LockedReferralForDelete,
  ReferralSqlRow,
  VoucherSqlRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-types/admin-finance-referrals.types.js';

const TENANT_TZ_CTE = `WITH tenant_tz AS (
  SELECT COALESCE(
    (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
    $2::text
  ) AS tz
)`;

export async function queryReferralsList(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
  page = 1,
  limit = 25,
  dateFrom?: string,
  dateTo?: string,
  search?: string,
): Promise<{ items: AdminFinanceReferralDomain[]; total: number }> {
  const params: unknown[] = [libraryId, ADMIN_FINANCE_REFERRALS_DEFAULT_TIMEZONE];
  let whereSql = ` WHERE ar.library_id = $1::uuid AND ar.deleted_at IS NULL`;
  if (branchId) {
    params.push(branchId);
    whereSql += ` AND ar.branch_id = $${params.length}::uuid`;
  }
  if (dateFrom) {
    params.push(dateFrom);
    whereSql += ` AND (ar.created_at AT TIME ZONE tenant_tz.tz)::date >= $${params.length}::date`;
  }
  if (dateTo) {
    params.push(dateTo);
    whereSql += ` AND (ar.created_at AT TIME ZONE tenant_tz.tz)::date <= $${params.length}::date`;
  }
  if (search) {
    params.push(`%${escapeReferralsLikePattern(search)}%`);
    const idx = params.length;
    whereSql += ` AND (COALESCE(m.name, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(m.member_code, '') ILIKE $${idx} ESCAPE '\\' OR ar.referred_member_names::text ILIKE $${idx} ESCAPE '\\')`;
  }

  const fromJoinSql = `
     FROM public.admin_referrals ar
     CROSS JOIN tenant_tz
     LEFT JOIN public.admin_members m ON m.id = ar.referrer_member_id AND m.library_id = ar.library_id AND m.deleted_at IS NULL
     LEFT JOIN public.branches b ON b.id = ar.branch_id AND b.library_id = ar.library_id AND b.deleted_at IS NULL`;

  const countRows = (await manager.query(
    `${TENANT_TZ_CTE} SELECT COUNT(*)::text AS total${fromJoinSql}${whereSql}`,
    params,
  )) as Array<{ total: string }>;
  const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

  const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
  const offset = (Math.max(1, Math.trunc(page)) - 1) * safeLimit;
  const dataParams = [...params, safeLimit, offset];
  const limitIdx = dataParams.length - 1;
  const offsetIdx = dataParams.length;

  const rows = (await manager.query(
    `${TENANT_TZ_CTE}
     SELECT ar.id::text AS id, ar.library_id::text AS library_id, ar.branch_id::text AS branch_id,
            b.name AS branch_name, ar.referrer_member_id::text AS referrer_member_id,
            m.name AS referrer_name, m.member_code AS referrer_code, m.phone AS referrer_phone,
            ar.referred_member_names,
            ar.bonus_earned_minor::text AS bonus_earned_minor, ar.redeemed_minor::text AS redeemed_minor,
            ar.balance_minor::text AS balance_minor, ar.currency,
            lv.id::text AS latest_voucher_id, lv.amount_minor::text AS latest_voucher_amount_minor,
            lv.currency AS latest_voucher_currency, lv.mode::text AS latest_voucher_mode,
            lv.utr_reference AS latest_voucher_utr, lv.authorized_by AS latest_voucher_authorized_by,
            lv.notes AS latest_voucher_notes, lv.student_upi AS latest_voucher_student_upi,
            lv.sub_channel AS latest_voucher_sub_channel, lv.invoice_credit_note AS latest_voucher_invoice_credit_note,
            lv.created_at AS latest_voucher_issued_at,
            ar.created_at${fromJoinSql}
     LEFT JOIN LATERAL (
       SELECT v.id, v.amount_minor, v.currency, v.mode, v.utr_reference, v.authorized_by, v.notes,
              v.student_upi, v.sub_channel, v.invoice_credit_note, v.created_at
         FROM public.admin_referral_payout_vouchers v
        WHERE v.referral_id = ar.id AND v.library_id = ar.library_id AND v.deleted_at IS NULL
        ORDER BY v.created_at DESC, v.id DESC
        LIMIT 1
     ) lv ON true${whereSql}
     ORDER BY ar.created_at DESC, ar.id DESC
     LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
    dataParams,
  )) as ReferralSqlRow[];

  return { items: rows.map(mapReferralRow), total };
}

export async function memberExistsForReferralBranch(
  manager: EntityManager, libraryId: string, branchId: string, memberId: string,
): Promise<{ id: string; name?: string | null; memberCode?: string | null; phone?: string | null } | null> {
  const rows = (await manager.query(
    `SELECT id::text AS id, name, member_code, phone FROM public.admin_members
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid
        AND status::text = 'ACTIVE' AND deleted_at IS NULL LIMIT 1`,
    [libraryId, branchId, memberId],
  )) as Array<{ id: string; name?: string | null; member_code?: string | null; phone?: string | null }>;
  const r = rows[0];
  return r ? { id: r.id, name: r.name ?? null, memberCode: r.member_code ?? null, phone: r.phone ?? null } : null;
}

export async function findActiveReferralForMember(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
): Promise<{ id: string } | null> {
  const rows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_referrals
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND referrer_member_id = $3::uuid
        AND deleted_at IS NULL LIMIT 1`,
    [libraryId, branchId, memberId],
  )) as Array<{ id: string }>;
  return rows[0] ? { id: rows[0].id } : null;
}

export async function findReferralBalance(
  manager: EntityManager,
  libraryId: string,
  referralId: string,
  branchId?: string,
): Promise<{ id: string; balanceMinor: string } | null> {
  const rows = (await manager.query(
    `SELECT id::text AS id, balance_minor::text AS balance_minor
       FROM public.admin_referrals
      WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
      LIMIT 1`,
    [libraryId, referralId, branchId ?? null],
  )) as Array<{ id: string; balance_minor: string }>;
  return rows[0] ? { id: rows[0].id, balanceMinor: rows[0].balance_minor } : null;
}

export async function queryReferralVouchers(
  manager: EntityManager,
  libraryId: string,
  referralId: string,
  branchId?: string,
): Promise<AdminFinanceReferralVoucherDomain[]> {
  const rows = (await manager.query(
    `SELECT v.id::text AS id, v.branch_id::text AS branch_id, v.referral_id::text AS referral_id,
            v.amount_minor::text AS amount_minor, v.currency, v.mode::text AS mode,
            v.utr_reference, v.authorized_by, v.notes,
            v.student_upi, v.sub_channel, v.invoice_credit_note, v.created_at
       FROM public.admin_referral_payout_vouchers v
      WHERE v.library_id = $1::uuid
        AND v.referral_id = $2::uuid
        AND ($3::uuid IS NULL OR v.branch_id = $3::uuid)
        AND v.deleted_at IS NULL
      ORDER BY v.created_at DESC, v.id DESC`,
    [libraryId, referralId, branchId ?? null],
  )) as VoucherSqlRow[];
  return rows.map(mapVoucherRow);
}

export async function lockReferralForDelete(
  manager: EntityManager, libraryId: string, referralId: string, branchId?: string,
): Promise<LockedReferralForDelete | null> {
  const rows = (await manager.query(
    `SELECT ar.id::text AS id, ar.branch_id::text AS branch_id, ar.referrer_member_id::text AS referrer_member_id,
            ar.bonus_earned_minor::text AS bonus_earned_minor, ar.redeemed_minor::text AS redeemed_minor,
            ar.balance_minor::text AS balance_minor, ar.currency,
            EXISTS (SELECT 1 FROM public.admin_referral_payout_vouchers v WHERE v.library_id = ar.library_id AND v.referral_id = ar.id AND v.deleted_at IS NULL) AS has_vouchers
       FROM public.admin_referrals ar
      WHERE ar.library_id = $1::uuid AND ar.id = $2::uuid AND ($3::uuid IS NULL OR ar.branch_id = $3::uuid) AND ar.deleted_at IS NULL
      FOR UPDATE OF ar`,
    [libraryId, referralId, branchId ?? null],
  )) as Array<{ id: string; branch_id: string; referrer_member_id: string; bonus_earned_minor: string; redeemed_minor: string; balance_minor: string; currency: string; has_vouchers: boolean }>;
  const r = rows[0];
  return r ? { id: r.id, branchId: r.branch_id, referrerMemberId: r.referrer_member_id, bonusEarnedMinor: r.bonus_earned_minor, redeemedMinor: r.redeemed_minor, balanceMinor: r.balance_minor, currency: r.currency, hasVouchers: Boolean(r.has_vouchers) } : null;
}
