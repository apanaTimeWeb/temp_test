// RESPONSIBILITY: Parameterized SQL repository for manager member trust scores (manager_member_trust_scores).
// FLOW: ManagerFinanceTrustScoresService -> ManagerFinanceTrustScoresRepository -> PostgreSQL (manager_member_trust_scores, admin_members)

import { Injectable } from '@nestjs/common';

import { ManagerFinanceTrustScoresNotFoundException } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-exceptions/manager-finance-trust-scores.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { ManagerFinanceTrustScoreDomain } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-domain/manager-finance-trust-scores.domain.js';
import type { ManagerTrustScoresQueryDto } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-dto/manager-finance-trust-scores.dto.js';

/**
 * [Scope: TENANT_DB] manager-finance-trust-scores.repository implementation.
 */
@Injectable()
export class ManagerFinanceTrustScoresRepository {
  private buildWhere(
    libraryId: string,
    query: ManagerTrustScoresQueryDto,
  ): { where: string; params: unknown[] } {
    const params: unknown[] = [libraryId];
    let where = `t.library_id = $1::uuid AND t.deleted_at IS NULL`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND t.branch_id = $${params.length}::uuid`;
    }
    if (query.badge?.trim()) {
      params.push(query.badge.trim().toUpperCase());
      where += ` AND t.badge::text = $${params.length}`;
    }
    if (query.shift?.trim()) {
      params.push(query.shift.trim());
      where += ` AND LOWER(COALESCE(sh.name, 'Full Day')) = LOWER($${params.length})`;
    }
    if (query.search?.trim()) {
      params.push(`%${query.search.trim()}%`);
      where += ` AND (LOWER(m.name) LIKE LOWER($${params.length}) OR LOWER(m.member_code) LIKE LOWER($${params.length}))`;
    }
    return { where, params };
  }

  async listTrustScores(
    manager: EntityManager,
    libraryId: string,
    query: ManagerTrustScoresQueryDto,
  ): Promise<{ items: ManagerFinanceTrustScoreDomain[]; total: number; page: number; limit: number }> {
    const { where, params } = this.buildWhere(libraryId, query);
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 100)));
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
         FROM public.manager_member_trust_scores t
         JOIN public.admin_members m
           ON m.id = t.member_id
          AND m.library_id = t.library_id
          AND m.deleted_at IS NULL
         LEFT JOIN public.admin_shifts sh
           ON sh.id = m.shift_id
          AND sh.library_id = t.library_id
          AND sh.deleted_at IS NULL
        WHERE ${where}`,
      params,
    )) as Array<{ total: number }>;

    const rows = (await manager.query(
      `SELECT
        t.id, t.branch_id AS "branchId", t.member_id AS "memberId",
        m.member_code AS "smartId", m.name AS "studentName", COALESCE(m.phone, '') AS phone,
        COALESCE(sh.name, 'Full Day') AS shift,
        t.trust_score AS "trustScore", t.total_promises AS "totalPromises",
        t.times_changed AS "timesChanged", t.fulfilled_count AS "fulfilledCount",
        t.badge
       FROM public.manager_member_trust_scores t
       JOIN public.admin_members m
         ON m.id = t.member_id
        AND m.library_id = t.library_id
        AND m.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh
         ON sh.id = m.shift_id
        AND sh.library_id = t.library_id
        AND sh.deleted_at IS NULL
      WHERE ${where}
      ORDER BY t.trust_score DESC, m.name ASC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )) as ManagerFinanceTrustScoreDomain[];

    return { items: rows, total: countRows[0]?.total ?? 0, page, limit };
  }

  async listTrustScoresForExport(
    manager: EntityManager,
    libraryId: string,
    query: ManagerTrustScoresQueryDto,
  ): Promise<ManagerFinanceTrustScoreDomain[]> {
    const { where, params } = this.buildWhere(libraryId, query);
    return (await manager.query(
      `SELECT
        t.id, t.branch_id AS "branchId", t.member_id AS "memberId",
        m.member_code AS "smartId", m.name AS "studentName", COALESCE(m.phone, '') AS phone,
        COALESCE(sh.name, 'Full Day') AS shift,
        t.trust_score AS "trustScore", t.total_promises AS "totalPromises",
        t.times_changed AS "timesChanged", t.fulfilled_count AS "fulfilledCount",
        t.badge
       FROM public.manager_member_trust_scores t
       JOIN public.admin_members m
         ON m.id = t.member_id
        AND m.library_id = t.library_id
        AND m.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh
         ON sh.id = m.shift_id
        AND sh.library_id = t.library_id
        AND sh.deleted_at IS NULL
      WHERE ${where}
      ORDER BY t.trust_score DESC, m.name ASC
      LIMIT 5000`,
      params,
    )) as ManagerFinanceTrustScoreDomain[];
  }

  async getBySmartIdOrMemberId(
    manager: EntityManager,
    libraryId: string,
    smartId: string,
  ): Promise<ManagerFinanceTrustScoreDomain> {
    const rows = (await manager.query(
      `SELECT
        t.id, t.branch_id AS "branchId", t.member_id AS "memberId",
        m.member_code AS "smartId", m.name AS "studentName", COALESCE(m.phone, '') AS phone,
        COALESCE(sh.name, 'Full Day') AS shift,
        t.trust_score AS "trustScore", t.total_promises AS "totalPromises",
        t.times_changed AS "timesChanged", t.fulfilled_count AS "fulfilledCount",
        t.badge
       FROM public.manager_member_trust_scores t
       JOIN public.admin_members m
         ON m.id = t.member_id
        AND m.library_id = t.library_id
        AND m.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh
         ON sh.id = m.shift_id
        AND sh.library_id = t.library_id
        AND sh.deleted_at IS NULL
      WHERE t.library_id = $1::uuid AND t.deleted_at IS NULL
        AND (LOWER(m.member_code) = LOWER($2) OR m.id::text = $2)
      LIMIT 1`,
      [libraryId, smartId.trim()],
    )) as ManagerFinanceTrustScoreDomain[];

    if (!rows[0]) throw new ManagerFinanceTrustScoresNotFoundException('Member trust score not found');
    return rows[0];
  }
}
