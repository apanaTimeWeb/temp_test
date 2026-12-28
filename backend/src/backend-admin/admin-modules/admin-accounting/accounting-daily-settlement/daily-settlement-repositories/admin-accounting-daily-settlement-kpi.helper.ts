// RESPONSIBILITY: Currency-grouped and tenant-timezone-aware KPI aggregation helper for admin_daily_settlements.
// FLOW: AdminAccountingDailySettlementReadRepository -> kpi.helper.ts -> PostgreSQL

import {
  ADMIN_ACCOUNTING_SETTLEMENT_DEFAULT_CURRENCY,
  ADMIN_ACCOUNTING_SETTLEMENT_DEFAULT_TIMEZONE,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-constants/admin-accounting-daily-settlement.constants.js';
import { escapeLikePattern } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-mappers/admin-accounting-daily-settlement-row.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminAccountingDailySettlementCurrencyKpi,
  AdminAccountingDailySettlementKpisDomain,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-domain/admin-accounting-daily-settlement.domain.js';
import type {
  KpiCurrencyQueryRow,
  KpiQueryRow,
  SettlementKpiFilters,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-types/admin-accounting-daily-settlement.types.js';

const KPI_FROM_JOIN = `FROM public.admin_daily_settlements s
  LEFT JOIN public.branches b ON b.id = s.branch_id AND b.library_id = s.library_id AND b.deleted_at IS NULL`;

function buildKpiAggregateColumns(windowExpr: string, currencyPred: string): string {
  const andCur = currencyPred ? ` AND ${currencyPred}` : '';
  const whereCur = currencyPred ? ` WHERE ${currencyPred}` : '';
  return `
      COUNT(s.id)::int AS total_settlements,
      COUNT(s.id) FILTER (WHERE s.status = 'PENDING_APPROVAL')::int AS pending_approval_count,
      COUNT(s.id) FILTER (WHERE s.status = 'APPROVED')::int AS approved_count,
      COUNT(s.id) FILTER (WHERE s.status = 'DISCREPANCY_FLAGGED')::int AS discrepancy_count,
      COALESCE(SUM(s.cash_collected_minor)${whereCur ? ` FILTER (${whereCur.trim()})` : ''}, 0)::text AS total_cash_collected_minor,
      COALESCE(SUM(s.upi_collected_minor)${whereCur ? ` FILTER (${whereCur.trim()})` : ''}, 0)::text AS total_upi_collected_minor,
      COALESCE(SUM(s.difference_minor)${whereCur ? ` FILTER (${whereCur.trim()})` : ''}, 0)::text AS total_difference_minor,
      COALESCE(SUM(s.expected_closing_cash_minor) FILTER (WHERE ${windowExpr}${andCur}), 0)::text AS expected_cash_minor,
      COALESCE(SUM(s.actual_handover_cash_minor) FILTER (WHERE ${windowExpr} AND s.status = 'APPROVED'${andCur}), 0)::text AS cleared_cash_minor,
      COALESCE(SUM(s.expected_closing_cash_minor) FILTER (WHERE s.status = 'PENDING_APPROVAL'${andCur}), 0)::text AS pending_handover_minor,
      COALESCE(SUM(ABS(s.difference_minor)) FILTER (WHERE s.status = 'DISCREPANCY_FLAGGED' AND s.difference_minor < 0${andCur}), 0)::text AS discrepancy_shortage_minor,
      COALESCE(SUM(s.difference_minor) FILTER (WHERE s.status = 'DISCREPANCY_FLAGGED' AND s.difference_minor > 0${andCur}), 0)::text AS discrepancy_surplus_minor`;
}

function mapCurrencyRow(r: KpiCurrencyQueryRow): AdminAccountingDailySettlementCurrencyKpi {
  return {
    currency: r.currency,
    totalSettlements: Number(r.total_settlements ?? 0),
    pendingApprovalCount: Number(r.pending_approval_count ?? 0),
    approvedCount: Number(r.approved_count ?? 0),
    discrepancyCount: Number(r.discrepancy_count ?? 0),
    totalCashCollectedMinor: String(r.total_cash_collected_minor ?? '0'),
    totalUpiCollectedMinor: String(r.total_upi_collected_minor ?? '0'),
    totalDifferenceMinor: String(r.total_difference_minor ?? '0'),
    expectedCashMinor: String(r.expected_cash_minor ?? '0'),
    clearedCashMinor: String(r.cleared_cash_minor ?? '0'),
    pendingHandoverMinor: String(r.pending_handover_minor ?? '0'),
    discrepancyShortageMinor: String(r.discrepancy_shortage_minor ?? '0'),
    discrepancySurplusMinor: String(r.discrepancy_surplus_minor ?? '0'),
  };
}

/**
 * [Scope: TENANT_DB] Computes settlement KPIs scoped to tenant TZ, optional date/search filters, and per-currency grouping.
 * Prevents mixed-currency SUM corruption by restricting scalar KPI totals to currency_ref and exposing full byCurrency[].
 */
export async function queryDailySettlementKpis(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
  filters?: SettlementKpiFilters,
): Promise<AdminAccountingDailySettlementKpisDomain> {
  const startDate = filters?.startDate?.trim() || null;
  const endDate = filters?.endDate?.trim() || null;
  const searchPattern = filters?.search?.trim() ? `%${escapeLikePattern(filters.search.trim())}%` : null;
  const hasRangeFilter = Boolean(startDate || endDate);
  const windowExpr = 'TRUE';
  const params: unknown[] = [libraryId, branchId ?? null, ADMIN_ACCOUNTING_SETTLEMENT_DEFAULT_TIMEZONE, ADMIN_ACCOUNTING_SETTLEMENT_DEFAULT_CURRENCY, startDate, endDate, searchPattern];
  const baseWhere = `WHERE s.library_id = $1::uuid AND ($2::uuid IS NULL OR s.branch_id = $2::uuid)
     AND ($5::date IS NULL OR s.settlement_date >= $5::date) AND ($6::date IS NULL OR s.settlement_date <= $6::date)
     AND ($7::text IS NULL OR s.manager_name ILIKE $7::text ESCAPE '\\' OR s.shift_name ILIKE $7::text ESCAPE '\\' OR s.bank_reference_number ILIKE $7::text ESCAPE '\\' OR b.name ILIKE $7::text ESCAPE '\\')
     AND UPPER(COALESCE(s.status::text, '')) <> 'REJECTED'
     AND s.deleted_at IS NULL`;
  const cte = `WITH tenant_tz AS (
    SELECT COALESCE((SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), $3::text) AS tz
  ), bounds AS (SELECT tenant_tz.tz, (NOW() AT TIME ZONE tenant_tz.tz)::date AS today FROM tenant_tz),
  currency_ref AS (
    SELECT COALESCE((SELECT s0.currency FROM public.admin_daily_settlements s0 WHERE s0.library_id = $1::uuid AND ($2::uuid IS NULL OR s0.branch_id = $2::uuid) AND UPPER(COALESCE(s0.status::text, '')) <> 'REJECTED' AND s0.deleted_at IS NULL GROUP BY s0.currency ORDER BY COUNT(*) DESC, SUM(s0.cash_collected_minor + s0.upi_collected_minor) DESC, s0.currency ASC LIMIT 1), $4::text) AS currency
  ), filtered_s AS (
    SELECT s.* ${KPI_FROM_JOIN} ${baseWhere}
  )`;
  const summarySql = `${cte} SELECT ${buildKpiAggregateColumns(windowExpr, 's.id IS NOT NULL AND s.currency = currency_ref.currency')},
      currency_ref.currency AS currency, bounds.today::text AS business_date, bounds.tz AS timezone
    FROM bounds CROSS JOIN currency_ref LEFT JOIN filtered_s s ON TRUE GROUP BY currency_ref.currency, bounds.today, bounds.tz`;
  const byCurrencySql = `${cte} SELECT s.currency AS currency, ${buildKpiAggregateColumns(windowExpr, '')}
    FROM filtered_s s CROSS JOIN bounds GROUP BY s.currency ORDER BY s.currency ASC`;
  const [rows, currencyRows] = await Promise.all([
    manager.query(summarySql, params) as Promise<KpiQueryRow[]>,
    manager.query(byCurrencySql, params) as Promise<KpiCurrencyQueryRow[]>,
  ]);
  const r = rows[0];
  return {
    totalSettlements: Number(r?.total_settlements ?? 0),
    pendingApprovalCount: Number(r?.pending_approval_count ?? 0),
    approvedCount: Number(r?.approved_count ?? 0),
    discrepancyCount: Number(r?.discrepancy_count ?? 0),
    totalCashCollectedMinor: String(r?.total_cash_collected_minor ?? '0'),
    totalUpiCollectedMinor: String(r?.total_upi_collected_minor ?? '0'),
    totalDifferenceMinor: String(r?.total_difference_minor ?? '0'),
    expectedCashMinor: String(r?.expected_cash_minor ?? '0'),
    clearedCashMinor: String(r?.cleared_cash_minor ?? '0'),
    pendingHandoverMinor: String(r?.pending_handover_minor ?? '0'),
    discrepancyShortageMinor: String(r?.discrepancy_shortage_minor ?? '0'),
    discrepancySurplusMinor: String(r?.discrepancy_surplus_minor ?? '0'),
    totalPendingCount: Number(r?.pending_approval_count ?? 0),
    totalFlaggedCount: Number(r?.discrepancy_count ?? 0),
    currency: r?.currency ?? ADMIN_ACCOUNTING_SETTLEMENT_DEFAULT_CURRENCY,
    byCurrency: currencyRows.map(mapCurrencyRow),
    businessDate: r?.business_date ?? undefined,
    timezone: r?.timezone ?? ADMIN_ACCOUNTING_SETTLEMENT_DEFAULT_TIMEZONE,
    dateScope: { mode: hasRangeFilter ? 'range' : 'all', startDate, endDate },
  };
}
