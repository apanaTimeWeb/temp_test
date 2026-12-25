// RESPONSIBILITY: Currency-grouped and tenant-timezone-aware BigInt KPI aggregation helper for admin_expenses.
// FLOW: AdminAccountingExpensesReadRepository -> kpi.helper.ts -> PostgreSQL

import {
  ADMIN_ACCOUNTING_EXPENSES_DEFAULT_CURRENCY,
  ADMIN_ACCOUNTING_EXPENSES_DEFAULT_TIMEZONE,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-constants/admin-accounting-expenses.constants.js';
import { escapeLikePattern } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-mappers/admin-accounting-expenses-row.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminAccountingExpenseCurrencyKpi,
  AdminAccountingExpensesKpisDomain,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-domain/admin-accounting-expenses.domain.js';
import type {
  ExpenseKpiCurrencyRow,
  ExpenseKpiFilters,
  ExpenseKpiSummaryRow,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-types/admin-accounting-expenses.types.js';

const KPI_FROM_JOIN = `FROM public.admin_expenses e
  LEFT JOIN public.branches b ON b.id = e.branch_id AND b.library_id = e.library_id AND b.deleted_at IS NULL`;

function buildAggregateColumns(currencyPred: string): string {
  const andCur = currencyPred ? ` AND ${currencyPred}` : '';
  return `
      COUNT(*)::int AS total_count,
      COUNT(*) FILTER (WHERE e.status::text = 'PENDING_APPROVAL')::int AS pending_count,
      COUNT(*) FILTER (WHERE e.status::text = 'APPROVED')::int AS approved_count,
      COUNT(*) FILTER (WHERE e.status::text = 'REJECTED')::int AS rejected_count,
      COUNT(DISTINCT LOWER(e.category_name))::int AS category_count,
      COALESCE(SUM(e.amount_minor) FILTER (WHERE e.status::text = 'APPROVED'${andCur}), 0)::text AS approved_total_minor,
      COALESCE(SUM(e.amount_minor) FILTER (WHERE e.status::text = 'PENDING_APPROVAL'${andCur}), 0)::text AS pending_total_minor,
      COALESCE(SUM(e.amount_minor) FILTER (WHERE e.status::text = 'REJECTED'${andCur}), 0)::text AS rejected_total_minor,
      COALESCE(SUM(e.amount_minor) FILTER (WHERE e.status::text IN ('APPROVED', 'PENDING_APPROVAL')${andCur}), 0)::text AS active_total_minor`;
}

function mapCurrencyKpi(r: ExpenseKpiCurrencyRow): AdminAccountingExpenseCurrencyKpi {
  return {
    currency: r.currency,
    totalCount: Number(r.total_count ?? 0),
    pendingCount: Number(r.pending_count ?? 0),
    approvedCount: Number(r.approved_count ?? 0),
    rejectedCount: Number(r.rejected_count ?? 0),
    categoryCount: Number(r.category_count ?? 0),
    approvedTotalMinor: String(r.approved_total_minor ?? '0'),
    pendingTotalMinor: String(r.pending_total_minor ?? '0'),
    rejectedTotalMinor: String(r.rejected_total_minor ?? '0'),
    activeTotalMinor: String(r.active_total_minor ?? '0'),
  };
}

/**
 * [Scope: TENANT_DB] Computes currency-grouped BigInt expense KPIs in tenant_tz without collapsing counts on status tab switches.
 * Excludes REJECTED from activeTotalMinor and prevents mixed-currency SUM corruption by exposing byCurrency[].
 */
export async function queryExpenseKpis(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
  filters?: ExpenseKpiFilters,
): Promise<AdminAccountingExpensesKpisDomain> {
  const startDate = filters?.startDate?.trim() || null;
  const endDate = filters?.endDate?.trim() || null;
  const categoryId = filters?.categoryId?.trim().toLowerCase() || null;
  const categoryName = filters?.categoryName?.trim() || null;
  const searchPattern = filters?.search?.trim() ? `%${escapeLikePattern(filters.search.trim())}%` : null;
  const hasRangeFilter = Boolean(startDate || endDate);

  const params: unknown[] = [
    libraryId, branchId ?? null, ADMIN_ACCOUNTING_EXPENSES_DEFAULT_TIMEZONE,
    ADMIN_ACCOUNTING_EXPENSES_DEFAULT_CURRENCY, startDate, endDate, categoryId, categoryName, searchPattern,
  ];
  const baseWhere = `WHERE e.library_id = $1::uuid
     AND ($2::uuid IS NULL OR e.branch_id = $2::uuid)
     AND ($5::date IS NULL OR e.expense_date >= $5::date)
     AND ($6::date IS NULL OR e.expense_date <= $6::date)
     AND ($7::uuid IS NULL OR e.category_id = $7::uuid)
     AND ($8::text IS NULL OR LOWER(e.category_name) = LOWER($8::text))
     AND ($9::text IS NULL OR e.description ILIKE $9::text ESCAPE '\\' OR e.paid_by ILIKE $9::text ESCAPE '\\' OR e.category_name ILIKE $9::text ESCAPE '\\' OR e.vendor_name ILIKE $9::text ESCAPE '\\' OR e.voucher_no ILIKE $9::text ESCAPE '\\' OR COALESCE(e.notes, '') ILIKE $9::text ESCAPE '\\' OR COALESCE(e.requested_by, '') ILIKE $9::text ESCAPE '\\' OR COALESCE((SELECT NULLIF(BTRIM(st.name), '') FROM public.admin_staff st WHERE st.library_id = e.library_id AND st.id::text = BTRIM(e.requested_by) AND st.deleted_at IS NULL LIMIT 1), (SELECT NULLIF(BTRIM(u.display_name), '') FROM public.users u WHERE u.id::text = BTRIM(e.requested_by) AND u.deleted_at IS NULL LIMIT 1), '') ILIKE $9::text ESCAPE '\\' OR b.name ILIKE $9::text ESCAPE '\\')
     AND e.deleted_at IS NULL`;

  const cte = `WITH tenant_tz AS (
    SELECT COALESCE((SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), $3::text) AS tz
  ), bounds AS (
    SELECT tenant_tz.tz, (NOW() AT TIME ZONE tenant_tz.tz)::date AS today FROM tenant_tz
  ), currency_ref AS (
    SELECT COALESCE((SELECT e0.currency FROM public.admin_expenses e0 WHERE e0.library_id = $1::uuid AND ($2::uuid IS NULL OR e0.branch_id = $2::uuid) AND e0.deleted_at IS NULL ORDER BY e0.expense_date DESC, e0.created_at DESC, e0.id DESC LIMIT 1), $4::text) AS currency
  )`;

  const summarySql = `${cte} SELECT ${buildAggregateColumns('e.currency = currency_ref.currency')},
      currency_ref.currency AS currency, bounds.today::text AS business_date, bounds.tz AS timezone
    ${KPI_FROM_JOIN} CROSS JOIN bounds CROSS JOIN currency_ref ${baseWhere}
    GROUP BY currency_ref.currency, bounds.today, bounds.tz`;
  const byCurrencySql = `${cte} SELECT e.currency AS currency, ${buildAggregateColumns('')}
    ${KPI_FROM_JOIN} ${baseWhere}
    GROUP BY e.currency ORDER BY e.currency ASC`;

  const [rows, currencyRows] = await Promise.all([
    manager.query(summarySql, params) as Promise<ExpenseKpiSummaryRow[]>,
    manager.query(byCurrencySql, params) as Promise<ExpenseKpiCurrencyRow[]>,
  ]);
  const r = rows[0];
  return {
    totalCount: Number(r?.total_count ?? 0),
    pendingCount: Number(r?.pending_count ?? 0),
    approvedCount: Number(r?.approved_count ?? 0),
    rejectedCount: Number(r?.rejected_count ?? 0),
    categoryCount: Number(r?.category_count ?? 0),
    approvedTotalMinor: String(r?.approved_total_minor ?? '0'),
    pendingTotalMinor: String(r?.pending_total_minor ?? '0'),
    rejectedTotalMinor: String(r?.rejected_total_minor ?? '0'),
    activeTotalMinor: String(r?.active_total_minor ?? '0'),
    currency: r?.currency ?? ADMIN_ACCOUNTING_EXPENSES_DEFAULT_CURRENCY,
    byCurrency: currencyRows.map(mapCurrencyKpi),
    businessDate: r?.business_date ?? undefined,
    timezone: r?.timezone ?? ADMIN_ACCOUNTING_EXPENSES_DEFAULT_TIMEZONE,
    dateScope: { mode: hasRangeFilter ? 'range' : 'all', startDate, endDate },
  };
}
