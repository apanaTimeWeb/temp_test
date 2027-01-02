// RESPONSIBILITY: Read-only parameterized SQL queries for subscriptions list, detail, and tenant business date.
// FLOW: service | write repo -> ManagerFinanceSubscriptionsReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_SUBSCRIPTIONS_LIMITS } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-constants/manager-finance-subscriptions.constants.js';
import {
  ManagerFinanceSubscriptionsForbiddenException,
  ManagerFinanceSubscriptionsNotFoundException,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-exceptions/manager-finance-subscriptions.exceptions.js';
import { ManagerFinanceSubscriptionsMapper } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-mappers/manager-finance-subscriptions.mapper.js';
import {
  SUB_JOINS_SQL,
  SUB_SELECT_SQL,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerFinanceSubscriptionDomain } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-domain/manager-finance-subscriptions.domain.js';
import type {
  ManagerSubscriptionActorContext,
  ManagerSubscriptionListFilters,
  ManagerSubscriptionOptionsDomain,
  ManagerSubscriptionSqlRow,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-types/manager-finance-subscriptions.types.js';

@Injectable()
export class ManagerFinanceSubscriptionsReadRepository {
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

  /** Lists subscriptions with live PG enum cast, BigInt text casts, COUNT(*), and deterministic tie-breaker. */
  async listSubscriptions(
    manager: EntityManager,
    libraryId: string,
    filters: ManagerSubscriptionListFilters,
  ): Promise<{ items: ManagerFinanceSubscriptionDomain[]; total: number; page: number; limit: number }> {
    const params: unknown[] = [libraryId];
    let where = `sub.library_id = $1::uuid AND sub.deleted_at IS NULL`;
    if (filters.branchId) {
      params.push(filters.branchId);
      where += ` AND sub.branch_id = $${params.length}::uuid`;
    }
    if (filters.memberId) {
      params.push(filters.memberId);
      where += ` AND sub.member_id = $${params.length}::uuid`;
    }
    if (filters.status) {
      params.push(filters.status);
      where += ` AND sub.status = $${params.length}::public.manager_member_subscriptions_status_enum`;
    }
    if (filters.plan) {
      params.push(filters.plan);
      where += ` AND LOWER(COALESCE(p.name, 'Manual / Custom')) = LOWER($${params.length})`;
    }
    if (filters.shift) {
      const shiftTokens = filters.shift.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
      if (shiftTokens.length > 0) {
        params.push(shiftTokens);
        where += ` AND LOWER(COALESCE(sh.name, 'Full Day')) = ANY($${params.length}::text[])`;
      }
    }
    if (filters.search) {
      const escaped = filters.search.replace(/[%_\\]/g, '\\$&');
      params.push(`%${escaped}%`);
      where += ` AND (m.name ILIKE $${params.length} ESCAPE '\\' OR m.member_code ILIKE $${params.length} ESCAPE '\\' OR COALESCE(p.name, '') ILIKE $${params.length} ESCAPE '\\')`;
    }
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(MANAGER_SUBSCRIPTIONS_LIMITS.LIST_LIMIT_MAX, Math.max(1, filters.limit ?? 25));

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total ${SUB_JOINS_SQL} WHERE ${where}`,
      params,
    )) as Array<{ total: number | string }>;

    const rowParams = [...params, limit, (page - 1) * limit];
    const rows = (await manager.query(
      `SELECT ${SUB_SELECT_SQL} ${SUB_JOINS_SQL}
        WHERE ${where}
        ORDER BY sub.start_date DESC, sub.created_at DESC, sub.id DESC
        LIMIT $${rowParams.length - 1}::int OFFSET $${rowParams.length}::int`,
      rowParams,
    )) as ManagerSubscriptionSqlRow[];

    return {
      items: rows.map((row) => ManagerFinanceSubscriptionsMapper.toDomain(row)),
      total: Number(countRows[0]?.total ?? 0),
      page,
      limit,
    };
  }

  /** Fetches a single subscription within tenant and branch scope. */
  async getSubscriptionById(
    manager: EntityManager,
    libraryId: string,
    id: string,
    actor: ManagerSubscriptionActorContext = {},
  ): Promise<ManagerFinanceSubscriptionDomain> {
    const rows = (await manager.query(
      `SELECT ${SUB_SELECT_SQL} ${SUB_JOINS_SQL}
        WHERE sub.library_id = $1::uuid AND sub.id = $2::uuid AND sub.deleted_at IS NULL
        LIMIT 1`,
      [libraryId, id],
    )) as ManagerSubscriptionSqlRow[];
    const row = rows[0];
    if (!row) throw new ManagerFinanceSubscriptionsNotFoundException('Subscription not found');
    if (actor.actorBranchId && row.branchId !== actor.actorBranchId) {
      throw new ManagerFinanceSubscriptionsForbiddenException('Cross-branch access denied');
    }
    return ManagerFinanceSubscriptionsMapper.toDomain(row);
  }

  /** Lists active branch-scoped membership plans and shifts for subscription upgrade dropdowns. */
  async listOptions(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<ManagerSubscriptionOptionsDomain> {
    const planRows = (await manager.query(
      `SELECT id::text AS id, name, COALESCE(duration_days, 30)::int AS "durationDays",
              COALESCE(price_minor, 0)::bigint::text AS "priceMinorText",
              compare_price_minor::bigint::text AS "comparePriceMinorText",
              applicable_shift_ids AS "applicableShiftIds",
              COALESCE(NULLIF(BTRIM(shift_selection_mode), ''), 'ALL_SHIFTS') AS "shiftSelectionMode",
              currency, branch_applicability AS "branchApplicability",
              shift_rates_minor AS "shiftRatesMinor"
         FROM public.admin_membership_plans
        WHERE library_id = $1::uuid AND COALESCE(status::text, 'ACTIVE') = 'ACTIVE' AND deleted_at IS NULL
        ORDER BY duration_days ASC, name ASC, id ASC LIMIT 100`,
      [libraryId],
    )) as Array<{
      id: string; name: string; durationDays: number; priceMinorText: string;
      comparePriceMinorText?: string | null; applicableShiftIds?: unknown; shiftSelectionMode?: string;
      currency: string; branchApplicability: string | null; shiftRatesMinor?: Record<string, unknown> | null;
    }>;
    const shiftParams: unknown[] = [libraryId];
    let shiftWhere = `library_id = $1::uuid AND active = true AND deleted_at IS NULL`;
    if (branchId) {
      shiftParams.push(branchId);
      shiftWhere += ` AND branch_id = $${shiftParams.length}::uuid`;
    }
    const shiftRows = (await manager.query(
      `SELECT id::text AS id, name, COALESCE(monthly_price_minor, 0)::bigint::text AS "monthlyPriceMinorText"
         FROM public.admin_shifts WHERE ${shiftWhere} ORDER BY name ASC, id ASC LIMIT 100`,
      shiftParams,
    )) as Array<{ id: string; name: string; monthlyPriceMinorText: string }>;
    let branchNameLower = '';
    if (branchId) {
      const bRows = (await manager.query(
        `SELECT LOWER(BTRIM(name)) AS name FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
        [libraryId, branchId],
      )) as Array<{ name?: string }>;
      branchNameLower = String(bRows[0]?.name ?? '').trim().toLowerCase();
    }
    const filteredPlans = planRows.filter((p) => {
      if (!branchId) return true;
      const raw = (p.branchApplicability ?? '').trim();
      if (!raw || ['all', 'all branches'].includes(raw.toLowerCase())) return true;
      const tokens = raw.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
      return tokens.includes(branchId.trim().toLowerCase()) || (Boolean(branchNameLower) && tokens.includes(branchNameLower));
    });
    return {
      plans: filteredPlans.map((p) => {
        const big = BigInt(p.priceMinorText || '0');
        const cmpBig = p.comparePriceMinorText ? BigInt(p.comparePriceMinorText) : null;
        const comparePriceMinor = cmpBig !== null && cmpBig > 0n
          ? (cmpBig > BigInt(Number.MAX_SAFE_INTEGER) ? Number.MAX_SAFE_INTEGER : Number(cmpBig))
          : null;
        const applicableShiftIds = Array.isArray(p.applicableShiftIds)
          ? p.applicableShiftIds.map((x) => String(x ?? '').trim()).filter(Boolean)
          : [];
        let shiftRatesMinor: Record<string, number> | null = null;
        if (p.shiftRatesMinor && typeof p.shiftRatesMinor === 'object') {
          const parsedMap: Record<string, number> = {};
          for (const [k, v] of Object.entries(p.shiftRatesMinor)) {
            const n = Number(v);
            if (Number.isFinite(n) && n >= 0) parsedMap[k] = Math.trunc(n);
          }
          if (Object.keys(parsedMap).length > 0) shiftRatesMinor = parsedMap;
        }
        return {
          id: p.id, name: p.name, durationDays: p.durationDays,
          priceMinor: big > BigInt(Number.MAX_SAFE_INTEGER) ? Number.MAX_SAFE_INTEGER : Number(big),
          comparePriceMinor,
          applicableShiftIds,
          shiftSelectionMode: p.shiftSelectionMode || 'ALL_SHIFTS',
          currency: p.currency || 'INR', branchApplicability: p.branchApplicability ?? null,
          shiftRatesMinor,
        };
      }),
      shifts: shiftRows.map((s) => {
        const big = BigInt(s.monthlyPriceMinorText || '0');
        return {
          id: s.id,
          name: s.name,
          monthlyPriceMinor: big > BigInt(Number.MAX_SAFE_INTEGER) ? Number.MAX_SAFE_INTEGER : Number(big),
        };
      }),
    };
  }
}
