// RESPONSIBILITY: Parameterized read-only SQL repository for member trust scores with live PG badge enum & branch scope.
// FLOW: ManagerFinanceTrustScoresService -> ManagerFinanceTrustScoresRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_TRUST_SCORES_LIMITS } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-constants/manager-finance-trust-scores.constants.js';
import {
  ManagerFinanceTrustScoresForbiddenException,
  ManagerFinanceTrustScoresNotFoundException,
} from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-exceptions/manager-finance-trust-scores.exceptions.js';
import { ManagerFinanceTrustScoresMapper } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-mappers/manager-finance-trust-scores.mapper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerFinanceTrustScoreDomain } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-domain/manager-finance-trust-scores.domain.js';
import type {
  ManagerTrustScoreActorContext,
  ManagerTrustScoreListFilters,
  ManagerTrustScoreSqlRow,
} from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-types/manager-finance-trust-scores.types.js';

import {
  TRUST_SCORE_MODERATE_MIN,
  TRUST_SCORE_RELIABLE_MIN,
  TRUST_SCORE_UNRATED_BASELINE,
} from '@/core/utils/trust-score.utils.js';

const DERIVED_TRUST_CTE = `
  WITH derived_promises AS (
    SELECT
      p.library_id,
      p.branch_id,
      p.member_id,
      COUNT(p.id)::int AS total_promises,
      COALESCE(SUM(p.times_changed), 0)::int AS times_changed,
      COUNT(p.id) FILTER (WHERE p.status::text = 'FULFILLED')::int AS fulfilled_count,
      COUNT(p.id) FILTER (WHERE p.status::text = 'BROKEN')::int AS broken_count
    FROM public.manager_payment_promises p
    WHERE p.library_id = $1::uuid AND p.deleted_at IS NULL
    GROUP BY p.library_id, p.branch_id, p.member_id
  ),
  effective_scores AS (
    SELECT
      COALESCE(t.id, dp.member_id) AS id,
      COALESCE(t.library_id, dp.library_id) AS library_id,
      COALESCE(t.branch_id, dp.branch_id) AS branch_id,
      COALESCE(t.member_id, dp.member_id) AS member_id,
      CASE
        WHEN (COALESCE(dp.times_changed, t.times_changed, 0) + COALESCE(dp.broken_count, 0) + COALESCE(dp.fulfilled_count, t.fulfilled_count, 0)) = 0
          THEN ${TRUST_SCORE_UNRATED_BASELINE}
        ELSE COALESCE(
          t.trust_score,
          LEAST(100, GREATEST(0, 100 - COALESCE(dp.times_changed, 0) * 5 - COALESCE(dp.broken_count, 0) * 20 + COALESCE(dp.fulfilled_count, 0) * 2))
        )
      END::int AS trust_score,
      COALESCE(dp.total_promises, t.total_promises, 0)::int AS total_promises,
      COALESCE(dp.times_changed, t.times_changed, 0)::int AS times_changed,
      COALESCE(dp.fulfilled_count, t.fulfilled_count, 0)::int AS fulfilled_count,
      CASE
        WHEN (COALESCE(dp.times_changed, t.times_changed, 0) + COALESCE(dp.broken_count, 0) + COALESCE(dp.fulfilled_count, t.fulfilled_count, 0)) = 0
          THEN 'MODERATE'
        ELSE COALESCE(
          t.badge::text,
          CASE
            WHEN LEAST(100, GREATEST(0, 100 - COALESCE(dp.times_changed, 0) * 5 - COALESCE(dp.broken_count, 0) * 20 + COALESCE(dp.fulfilled_count, 0) * 2)) >= ${TRUST_SCORE_RELIABLE_MIN} THEN 'RELIABLE'
            WHEN LEAST(100, GREATEST(0, 100 - COALESCE(dp.times_changed, 0) * 5 - COALESCE(dp.broken_count, 0) * 20 + COALESCE(dp.fulfilled_count, 0) * 2)) >= ${TRUST_SCORE_MODERATE_MIN} THEN 'MODERATE'
            ELSE 'LOW'
          END
        )
      END AS badge
    FROM public.manager_member_trust_scores t
    FULL OUTER JOIN derived_promises dp
      ON dp.library_id = t.library_id
     AND dp.member_id = t.member_id
    WHERE (t.id IS NOT NULL AND t.library_id = $1::uuid AND t.deleted_at IS NULL)
       OR (t.id IS NULL AND dp.library_id = $1::uuid)
  )
`;

const TRUST_SELECT_SQL = `
  t.id, t.branch_id AS "branchId", t.member_id AS "memberId",
  m.member_code AS "smartId", m.name AS "studentName", COALESCE(m.phone, '') AS phone,
  COALESCE((
    SELECT STRING_AGG(sh2.name, ' + ' ORDER BY sh2.start_time ASC, sh2.name ASC)
      FROM public.admin_shifts sh2
     WHERE sh2.library_id = m.library_id AND sh2.branch_id = m.branch_id AND sh2.deleted_at IS NULL
       AND (sh2.id = m.shift_id OR sh2.id = ANY(COALESCE(m.additional_shift_ids, '{}'::uuid[])))
  ), sh.name, '') AS shift,
  t.trust_score AS "trustScore", t.total_promises AS "totalPromises",
  t.times_changed AS "timesChanged", t.fulfilled_count AS "fulfilledCount",
  t.badge::text AS badge
`;

const TRUST_JOINS_SQL = `
  FROM effective_scores t
  JOIN public.admin_members m ON m.id = t.member_id AND m.library_id = t.library_id AND m.branch_id = t.branch_id AND m.deleted_at IS NULL
  LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = t.library_id AND sh.branch_id = t.branch_id AND sh.deleted_at IS NULL
`;

@Injectable()
export class ManagerFinanceTrustScoresRepository {
  /** Verifies that a branch belongs to the tenant library and is active. */
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [branchId, libraryId],
    )) as Array<{ ok: number }>;
    return rows.length > 0;
  }

  /** Resolves tenant business date in library timezone. */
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

  /** Lists trust scores with live PG badge enum cast, branch-scoped joins, COUNT(*), and tie-breaker. */
  async listTrustScores(
    manager: EntityManager,
    libraryId: string,
    filters: ManagerTrustScoreListFilters,
  ): Promise<{ items: ManagerFinanceTrustScoreDomain[]; total: number; page: number; limit: number }> {
    const params: unknown[] = [libraryId];
    let where = `t.library_id = $1::uuid`;
    if (filters.branchId) {
      params.push(filters.branchId);
      where += ` AND t.branch_id = $${params.length}::uuid`;
    }
    if (filters.badge) {
      params.push(filters.badge);
      where += ` AND t.badge::text = $${params.length}::text`;
    }
    if (filters.shift) {
      const shiftTokens = filters.shift.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
      if (shiftTokens.length > 0) {
        params.push(shiftTokens);
        const idx = params.length;
        where += ` AND (LOWER(COALESCE(sh.name, '')) = ANY($${idx}::text[]) OR EXISTS (
          SELECT 1 FROM public.admin_shifts sh_f
           WHERE sh_f.library_id = m.library_id AND sh_f.branch_id = m.branch_id AND sh_f.deleted_at IS NULL
             AND sh_f.id = ANY(COALESCE(m.additional_shift_ids, '{}'::uuid[]))
             AND LOWER(sh_f.name) = ANY($${idx}::text[])
        ))`;
      }
    }
    if (filters.search) {
      const escaped = filters.search.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
      params.push(`%${escaped}%`);
      where += ` AND (LOWER(m.name) LIKE LOWER($${params.length}) ESCAPE '\\' OR LOWER(m.member_code) LIKE LOWER($${params.length}) ESCAPE '\\')`;
    }
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(MANAGER_TRUST_SCORES_LIMITS.LIST_LIMIT_MAX, Math.max(1, filters.limit ?? 25));

    const countRows = (await manager.query(
      `${DERIVED_TRUST_CTE} SELECT COUNT(*)::int AS total ${TRUST_JOINS_SQL} WHERE ${where}`,
      params,
    )) as Array<{ total: number | string }>;

    const rowParams = [...params, limit, (page - 1) * limit];
    const rows = (await manager.query(
      `${DERIVED_TRUST_CTE} SELECT ${TRUST_SELECT_SQL} ${TRUST_JOINS_SQL}
        WHERE ${where}
        ORDER BY t.trust_score DESC, m.name ASC, t.id DESC
        LIMIT $${rowParams.length - 1}::int OFFSET $${rowParams.length}::int`,
      rowParams,
    )) as ManagerTrustScoreSqlRow[];

    return { items: rows.map((row) => ManagerFinanceTrustScoresMapper.toDomain(row)), total: Number(countRows[0]?.total ?? 0), page, limit };
  }

  /** Fetches a single trust score by exact smartId or member UUID with SQL branch scoping before LIMIT 1. */
  async getBySmartIdOrMemberId(
    manager: EntityManager,
    libraryId: string,
    smartId: string,
    actor: ManagerTrustScoreActorContext = {},
  ): Promise<ManagerFinanceTrustScoreDomain> {
    const params: unknown[] = [libraryId, smartId];
    let branchSql = '';
    if (actor.actorBranchId) {
      params.push(actor.actorBranchId);
      branchSql = ` AND t.branch_id = $${params.length}::uuid`;
    }
    const rows = (await manager.query(
      `${DERIVED_TRUST_CTE} SELECT ${TRUST_SELECT_SQL} ${TRUST_JOINS_SQL}
        WHERE t.library_id = $1::uuid${branchSql}
          AND (LOWER(m.member_code) = LOWER($2) OR LOWER(m.id::text) = LOWER($2))
        LIMIT 1`,
      params,
    )) as ManagerTrustScoreSqlRow[];
    const row = rows[0];
    if (!row) throw new ManagerFinanceTrustScoresNotFoundException('Member trust score not found');
    if (actor.actorBranchId && row.branchId !== actor.actorBranchId) {
      throw new ManagerFinanceTrustScoresForbiddenException('Cross-branch access denied');
    }
    return ManagerFinanceTrustScoresMapper.toDomain(row);
  }
}
