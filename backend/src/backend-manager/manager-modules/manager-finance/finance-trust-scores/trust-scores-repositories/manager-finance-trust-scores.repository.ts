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
  async listTrustScores(
    manager: EntityManager,
    libraryId: string,
    query: ManagerTrustScoresQueryDto,
  ): Promise<ManagerFinanceTrustScoreDomain[]> {
    const params: unknown[] = [libraryId];
    let where = `t.library_id = $1::uuid AND t.deleted_at IS NULL`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND t.branch_id = $${params.length}::uuid`;
    }
    if (query.badge?.trim()) {
      params.push(query.badge.trim().toUpperCase());
      where += ` AND t.badge = $${params.length}`;
    }

    const rows = (await manager.query(
      `SELECT
        t.id, t.branch_id AS "branchId", t.member_id AS "memberId",
        m.member_code AS "smartId", m.name AS "studentName", m.phone,
        t.trust_score AS "trustScore", t.total_promises AS "totalPromises",
        t.times_changed AS "timesChanged", t.fulfilled_count AS "fulfilledCount",
        t.badge
       FROM public.manager_member_trust_scores t
       JOIN public.admin_members m ON m.id = t.member_id AND m.deleted_at IS NULL
      WHERE ${where}
      ORDER BY t.trust_score DESC, m.name ASC`,
      params,
    )) as ManagerFinanceTrustScoreDomain[];

    return rows;
  }

  async getBySmartIdOrMemberId(
    manager: EntityManager,
    libraryId: string,
    smartId: string,
  ): Promise<ManagerFinanceTrustScoreDomain> {
    const rows = (await manager.query(
      `SELECT
        t.id, t.branch_id AS "branchId", t.member_id AS "memberId",
        m.member_code AS "smartId", m.name AS "studentName", m.phone,
        t.trust_score AS "trustScore", t.total_promises AS "totalPromises",
        t.times_changed AS "timesChanged", t.fulfilled_count AS "fulfilledCount",
        t.badge
       FROM public.manager_member_trust_scores t
       JOIN public.admin_members m ON m.id = t.member_id AND m.deleted_at IS NULL
      WHERE t.library_id = $1::uuid AND t.deleted_at IS NULL
        AND (LOWER(m.member_code) = LOWER($2) OR m.id::text = $2)`,
      [libraryId, smartId.trim()],
    )) as ManagerFinanceTrustScoreDomain[];

    if (!rows[0]) throw new ManagerFinanceTrustScoresNotFoundException('Member trust score not found');
    return rows[0];
  }
}
