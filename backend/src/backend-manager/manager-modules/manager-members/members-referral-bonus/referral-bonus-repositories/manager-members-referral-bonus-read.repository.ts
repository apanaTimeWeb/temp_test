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

  private buildWhere(libraryId: string, branchId?: string): { where: string; params: unknown[] } {
    const params: unknown[] = [libraryId];
    let where = `r.library_id = $1::uuid AND r.deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      where += ` AND r.branch_id = $${params.length}::uuid`;
    }
    return { where, params };
  }

  async listReferrals(
    manager: EntityManager,
    libraryId: string,
    filters: ManagerReferralListFilters,
  ): Promise<{ items: ManagerReferralBonusDomain[]; total: number; page: number; limit: number }> {
    const { where, params } = this.buildWhere(libraryId, filters.branchId);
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
    branchId?: string,
  ): Promise<ManagerReferralBonusDomain[]> {
    const { where, params } = this.buildWhere(libraryId, branchId);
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

  async listMemberOptions(manager: EntityManager, libraryId: string, branchId?: string): Promise<ManagerReferralMemberOption[]> {
    const params: unknown[] = branchId ? [libraryId, branchId] : [libraryId];
    const branchClause = branchId ? ' AND m.branch_id = $2::uuid' : '';
    return (await manager.query(
      `SELECT m.id, m.member_code AS "memberCode", m.name, m.phone, s.seat_code AS "seatCode", m.status::text AS status
         FROM public.admin_members m
         LEFT JOIN public.admin_seats s
           ON s.id = m.seat_id AND s.library_id = m.library_id
          AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
        WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL${branchClause}
        ORDER BY m.name ASC, m.id ASC LIMIT ${String(MANAGER_REFERRAL_BONUS_LIMITS.MEMBER_OPTIONS_MAX)}`,
      params,
    )) as ManagerReferralMemberOption[];
  }
}
