// RESPONSIBILITY: Branch-scoped read SQL base repository for referral bonuses, options, and tenant date.
// FLOW: ManagerMembersReferralBonusRepository -> ManagerMembersReferralBonusReadRepository -> PostgreSQL

import { MANAGER_REFERRAL_BONUS_LIMITS } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-constants/manager-members-referral-bonus.constants.js';
import { ManagerMembersReferralBonusNotFoundException } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-exceptions/manager-members-referral-bonus.exceptions.js';
import { ManagerMembersReferralBonusMapper } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-mappers/manager-members-referral-bonus.mapper.js';
import {
  REFERRAL_JOIN_SQL,
  REFERRAL_SELECT_SQL,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-repositories/manager-members-referral-bonus-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerReferralBonusDomain } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-domain/manager-members-referral-bonus.domain.js';
import type {
  ManagerReferralListFilters,
  ManagerReferralMemberOption,
  ManagerReferralSqlRow,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-types/manager-members-referral-bonus.types.js';

export abstract class ManagerMembersReferralBonusReadRepository {
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [branchId, libraryId],
    )) as Array<{ ok: number }>;
    return rows.length > 0;
  }

  async resolveTenantBusinessDate(manager: EntityManager, libraryId: string): Promise<string> {
    const rows = (await manager.query(
      `SELECT to_char(NOW() AT TIME ZONE COALESCE(NULLIF(BTRIM(timezone), ''), 'Asia/Kolkata'), 'YYYY-MM-DD') AS "businessDate"
         FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId],
    )) as Array<{ businessDate?: string }>;
    const raw = rows[0]?.businessDate;
    return typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)
      ? raw
      : new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  }

  private buildWhere(filters: ManagerReferralListFilters, libraryId: string): { where: string; params: unknown[] } {
    const params: unknown[] = [libraryId];
    let where = `r.library_id = $1::uuid AND r.deleted_at IS NULL`;
    if (filters.branchId) {
      params.push(filters.branchId);
      where += ` AND r.branch_id = $${params.length}::uuid`;
    }
    if (filters.status === 'Pending') {
      where += ` AND COALESCE(r.redeemed_minor, 0) <= 0`;
    } else if (filters.status === 'Partial') {
      where += ` AND COALESCE(r.redeemed_minor, 0) > 0 AND COALESCE(r.balance_minor, 0) > 0`;
    } else if (filters.status === 'Adjusted in Renewal') {
      where += ` AND COALESCE(r.redeemed_minor, 0) > 0 AND COALESCE(r.balance_minor, 0) <= 0 AND (SELECT v.mode::text FROM public.admin_referral_payout_vouchers v WHERE v.library_id = r.library_id AND v.referral_id = r.id AND v.deleted_at IS NULL ORDER BY v.created_at DESC, v.id DESC LIMIT 1) = 'FEE_ADJUSTMENT'`;
    } else if (filters.status === 'Credited') {
      where += ` AND COALESCE(r.redeemed_minor, 0) > 0 AND COALESCE(r.balance_minor, 0) <= 0 AND (SELECT v.mode::text FROM public.admin_referral_payout_vouchers v WHERE v.library_id = r.library_id AND v.referral_id = r.id AND v.deleted_at IS NULL ORDER BY v.created_at DESC, v.id DESC LIMIT 1) = 'CASH_UPI'`;
    }
    if (filters.method === 'CASH_UPI' || filters.method === 'FEE_ADJUSTMENT') {
      params.push(filters.method);
      where += ` AND (SELECT v.mode::text FROM public.admin_referral_payout_vouchers v WHERE v.library_id = r.library_id AND v.referral_id = r.id AND v.deleted_at IS NULL ORDER BY v.created_at DESC, v.id DESC LIMIT 1) = $${params.length}`;
    }
    if (filters.search?.trim()) {
      const escaped = filters.search.trim().replace(/[\\%_]/g, '\\$&');
      params.push(`%${escaped}%`);
      const p = `$${params.length}`;
      where += ` AND (m.name ILIKE ${p} ESCAPE '\\' OR r.referred_member_names::text ILIKE ${p} ESCAPE '\\' OR r.id::text ILIKE ${p} ESCAPE '\\')`;
    }
    if (filters.dateFrom) {
      params.push(filters.dateFrom);
      where += ` AND to_char(r.created_at AT TIME ZONE COALESCE(NULLIF(BTRIM(l.timezone), ''), 'Asia/Kolkata'), 'YYYY-MM-DD') >= $${params.length}`;
    }
    if (filters.dateTo) {
      params.push(filters.dateTo);
      where += ` AND to_char(r.created_at AT TIME ZONE COALESCE(NULLIF(BTRIM(l.timezone), ''), 'Asia/Kolkata'), 'YYYY-MM-DD') <= $${params.length}`;
    }
    return { where, params };
  }

  async listReferrals(
    manager: EntityManager,
    libraryId: string,
    filters: ManagerReferralListFilters,
  ): Promise<{ items: ManagerReferralBonusDomain[]; total: number; page: number; limit: number }> {
    const { where, params } = this.buildWhere(filters, libraryId);
    const page = Math.max(1, Number(filters.page ?? 1));
    const limit = Math.min(MANAGER_REFERRAL_BONUS_LIMITS.LIST_LIMIT_MAX, Math.max(1, Number(filters.limit ?? 25)));
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total ${REFERRAL_JOIN_SQL} WHERE ${where}`,
      params,
    )) as Array<{ total: number | string }>;
    const rows = (await manager.query(
      `SELECT ${REFERRAL_SELECT_SQL} ${REFERRAL_JOIN_SQL}
        WHERE ${where}
        ORDER BY r.created_at DESC, r.id DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )) as ManagerReferralSqlRow[];
    return { items: rows.map((r) => ManagerMembersReferralBonusMapper.toDomain(r)), total: Number(countRows[0]?.total ?? 0), page, limit };
  }

  async listReferralsForExport(
    manager: EntityManager,
    libraryId: string,
    filters: ManagerReferralListFilters,
  ): Promise<ManagerReferralBonusDomain[]> {
    const { where, params } = this.buildWhere(filters, libraryId);
    const rows = (await manager.query(
      `SELECT ${REFERRAL_SELECT_SQL} ${REFERRAL_JOIN_SQL}
        WHERE ${where}
        ORDER BY r.created_at DESC, r.id DESC
        LIMIT ${String(MANAGER_REFERRAL_BONUS_LIMITS.EXPORT_MAX_ROWS)}`,
      params,
    )) as ManagerReferralSqlRow[];
    return rows.map((r) => ManagerMembersReferralBonusMapper.toDomain(r));
  }

  protected async getById(manager: EntityManager, libraryId: string, referralId: string): Promise<ManagerReferralBonusDomain> {
    const rows = (await manager.query(
      `SELECT ${REFERRAL_SELECT_SQL} ${REFERRAL_JOIN_SQL}
        WHERE r.library_id = $1::uuid AND r.id = $2::uuid AND r.deleted_at IS NULL LIMIT 1`,
      [libraryId, referralId],
    )) as ManagerReferralSqlRow[];
    if (!rows[0]) throw new ManagerMembersReferralBonusNotFoundException('Referral record not found');
    return ManagerMembersReferralBonusMapper.toDomain(rows[0]);
  }

  async listMemberOptions(manager: EntityManager, libraryId: string, branchId?: string, search?: string): Promise<ManagerReferralMemberOption[]> {
    const params: unknown[] = branchId ? [libraryId, branchId] : [libraryId];
    const branchClause = branchId ? ' AND m.branch_id = $2::uuid' : '';
    const trimmed = search?.trim();
    const searchClause = trimmed
      ? (() => {
          const escaped = trimmed.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
          params.push(`%${escaped}%`);
          const idx = params.length;
          return ` AND (m.name ILIKE $${idx} ESCAPE '\\' OR COALESCE(m.member_code, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(m.phone, '') ILIKE $${idx} ESCAPE '\\')`;
        })()
      : '';
    return (await manager.query(
      `SELECT m.id, m.member_code AS "memberCode", m.name, m.phone, s.seat_code AS "seatCode", m.status::text AS status,
              COALESCE(NULLIF(sh.monthly_price_minor, 0), pl.price_minor, 0)::bigint::text AS "monthlyFeeMinor",
              pl.name AS "planName", m.expiry_date::text AS "expiryDate", m.currency AS currency
         FROM public.admin_members m
         LEFT JOIN public.admin_seats s
           ON s.id = m.seat_id AND s.library_id = m.library_id
          AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
         LEFT JOIN public.admin_membership_plans pl
           ON pl.id = m.plan_id AND pl.library_id = m.library_id AND pl.deleted_at IS NULL
         LEFT JOIN public.admin_shifts sh
           ON sh.id = m.shift_id AND sh.library_id = m.library_id
          AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
        WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.status = 'ACTIVE'${branchClause}${searchClause}
        ORDER BY m.name ASC, m.id ASC LIMIT ${String(MANAGER_REFERRAL_BONUS_LIMITS.MEMBER_OPTIONS_MAX)}`,
      params,
    )) as ManagerReferralMemberOption[];
  }
}
