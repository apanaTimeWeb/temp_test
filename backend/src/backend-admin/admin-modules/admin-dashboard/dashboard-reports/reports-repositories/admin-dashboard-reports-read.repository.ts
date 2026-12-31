// RESPONSIBILITY: Parameterized tenant-timezone-aware read SQL queries for dashboard analytics reports.
// FLOW: AdminDashboardReportsRepository -> read.repository.ts -> PostgreSQL

import {
  ADMIN_DASHBOARD_REPORTS_DEFAULT_CURRENCY,
  ADMIN_DASHBOARD_REPORTS_DEFAULT_TIMEZONE,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-constants/admin-dashboard-reports.constants.js';
import {
  mapBranchSummaryReportRow,
  mapMonthlySeriesRow,
  mapReportTotalsRow,
  mapShiftOccupancyRow,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-mappers/admin-dashboard-reports.mapper.js';
import {
  buildDepositIncomeSubquery,
  buildPayrollExpenseSubquery,
  buildReportsBoundsCte,
  buildReportsCurrencyCte,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-repositories/admin-dashboard-reports-sql.helpers.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminDashboardReportRange,
  AdminDashboardReportsDomain,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-domain/admin-dashboard-reports.domain.js';
import type {
  AdminDashboardBranchSumSqlRow,
  AdminDashboardMonthlySqlRow,
  AdminDashboardShiftOccSqlRow,
  AdminDashboardTotalsSqlRow,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-types/admin-dashboard-reports.types.js';

export async function queryAdminDashboardReports(
  manager: EntityManager,
  libraryId: string,
  range: AdminDashboardReportRange,
  branchId?: string,
): Promise<AdminDashboardReportsDomain> {
  const boundsCte = buildReportsBoundsCte(range);
  const baseParams: unknown[] = [libraryId, ADMIN_DASHBOARD_REPORTS_DEFAULT_TIMEZONE];
  const shiftParams: unknown[] = [libraryId];
  let branchFilter = '';
  let branchFilterB = '';
  let branchFilterShift = '';
  if (branchId) {
    baseParams.push(branchId);
    shiftParams.push(branchId);
    branchFilter = ` AND branch_id = $3::uuid`;
    branchFilterB = ` AND b.id = $3::uuid`;
    branchFilterShift = ` AND m.branch_id = $2::uuid`;
  }
  const currencyParams: unknown[] = [...baseParams, ADMIN_DASHBOARD_REPORTS_DEFAULT_CURRENCY];
  const currencyIdx = currencyParams.length;
  const currencyCte = buildReportsCurrencyCte(branchFilter, currencyIdx);
  const shiftNameExpr = branchId
    ? 'sh.name'
    : `CASE WHEN (SELECT COUNT(*) FROM public.admin_shifts sh2 WHERE sh2.library_id = $1::uuid AND sh2.deleted_at IS NULL AND sh2.active = true AND lower(sh2.name) = lower(sh.name)) > 1 THEN sh.name || ' (' || COALESCE(b.name, '') || ')' ELSE sh.name END`;

  const totalsDepositSql = buildDepositIncomeSubquery(branchId ? ` AND sd.branch_id = $3::uuid` : '');
  const totalsPayrollSql = buildPayrollExpenseSubquery(branchId ? ` AND sp.branch_id = $3::uuid` : '');
  const branchDepositSql = buildDepositIncomeSubquery(` AND sd.branch_id = b.id`);
  const branchPayrollSql = buildPayrollExpenseSubquery(` AND sp.branch_id = b.id`);
  // Execute sequentially so queries share one snapshot safely inside a REPEATABLE READ transaction (zero concurrent-client pg races).
  const totalsRows = (await manager.query(
    `${boundsCte},
     ${currencyCte}
     SELECT
       ((SELECT COALESCE(SUM(amount_minor + COALESCE(late_fee_minor, 0)), 0)
          FROM public.admin_payments
         WHERE library_id = $1::uuid AND deleted_at IS NULL AND currency = report_currency.code
           AND status::text IN ('PAID', 'COMPLETED')
           AND payment_date >= bounds.start_date AND payment_date <= bounds.today${branchFilter})
        + ${totalsDepositSql})::text AS total_revenue_minor,
       ((SELECT COALESCE(SUM(amount_minor), 0)
          FROM public.admin_expenses
         WHERE library_id = $1::uuid AND deleted_at IS NULL AND currency = report_currency.code
           AND status::text = 'APPROVED'
           AND expense_date >= bounds.start_date AND expense_date <= bounds.today${branchFilter})
        + ${totalsPayrollSql})::text AS total_expense_minor,
       (SELECT COALESCE(SUM(ar.refund_amount_minor), 0)::text
          FROM public.admin_refunds ar
         WHERE ar.library_id = $1::uuid AND ar.deleted_at IS NULL AND ar.security_deposit_id IS NULL AND ar.currency = report_currency.code
           AND ar.status::text IN ('PROCESSED', 'DISBURSED')
           AND (ar.payment_id IS NULL OR EXISTS (SELECT 1 FROM public.admin_payments ap WHERE ap.id = ar.payment_id AND ap.library_id = $1::uuid AND ap.status::text IN ('PAID', 'COMPLETED') AND ap.deleted_at IS NULL))
           AND COALESCE(ar.processed_date, (ar.created_at AT TIME ZONE bounds.tz)::date) >= bounds.start_date
           AND COALESCE(ar.processed_date, (ar.created_at AT TIME ZONE bounds.tz)::date) <= bounds.today${branchId ? ` AND ar.branch_id = $3::uuid` : ''}) AS total_refund_minor,
       (SELECT COUNT(*)::int FROM public.admin_members
         WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE'${branchFilter}) AS total_active_members,
       report_currency.code AS currency_code
     FROM bounds CROSS JOIN report_currency`,
    currencyParams,
  )) as AdminDashboardTotalsSqlRow[];
  const shiftRows = (await manager.query(
    `SELECT ${shiftNameExpr} AS shift_name,
            CASE
              WHEN COALESCE(sh.capacity, 0) > 0 THEN
                CASE
                  WHEN COALESCE(seat_cap.physical_cnt, 0) > 0 THEN LEAST(sh.capacity, seat_cap.physical_cnt)
                  ELSE sh.capacity
                END
              ELSE COALESCE(seat_cap.physical_cnt, 0)
            END AS capacity,
            (SELECT COUNT(*)::int FROM public.admin_members m
              WHERE m.library_id = $1::uuid AND m.branch_id = sh.branch_id AND m.deleted_at IS NULL AND m.status::text = 'ACTIVE'
                AND (m.shift_id = sh.id OR sh.id = ANY(COALESCE(m.additional_shift_ids, ARRAY[]::uuid[])))${branchFilterShift}) AS active_members
       FROM public.admin_shifts sh
       LEFT JOIN public.branches b ON b.id = sh.branch_id AND b.library_id = sh.library_id AND b.deleted_at IS NULL
       LEFT JOIN LATERAL (
         SELECT COUNT(*) FILTER (WHERE st.shift_id = sh.id)::int AS cnt,
                COUNT(*)::int AS physical_cnt
         FROM public.admin_seats st
         WHERE st.library_id = sh.library_id AND st.branch_id = sh.branch_id
           AND (st.shift_id IS NULL OR st.shift_id = sh.id)
           AND st.deleted_at IS NULL
           AND st.status NOT IN ('MAINTENANCE'::public.admin_seats_status_enum, 'BROKEN'::public.admin_seats_status_enum)
       ) seat_cap ON true
      WHERE sh.library_id = $1::uuid AND sh.deleted_at IS NULL AND sh.active = true${branchId ? ` AND sh.branch_id = $2::uuid` : ''}
      ORDER BY sh.name ASC, sh.id ASC
      LIMIT 500`,
    shiftParams,
  )) as AdminDashboardShiftOccSqlRow[];
  const branchRows = (await manager.query(
    `${boundsCte},
     ${currencyCte}
     SELECT b.id AS branch_id,
            b.name AS branch_name,
            (SELECT COUNT(*)::int FROM public.admin_members m WHERE m.library_id = $1::uuid AND m.branch_id = b.id AND m.deleted_at IS NULL AND m.status::text = 'ACTIVE') AS active_members,
            (SELECT COUNT(*)::int FROM public.admin_seats s WHERE s.library_id = $1::uuid AND s.branch_id = b.id AND s.deleted_at IS NULL AND s.status::text IN ('OCCUPIED', 'EXPIRING')) AS occupied_seats,
            (SELECT COUNT(*)::int FROM public.admin_seats s WHERE s.library_id = $1::uuid AND s.branch_id = b.id AND s.deleted_at IS NULL) AS total_seats,
            ((SELECT COALESCE(SUM(p.amount_minor + COALESCE(p.late_fee_minor, 0)), 0) FROM public.admin_payments p WHERE p.library_id = $1::uuid AND p.branch_id = b.id AND p.deleted_at IS NULL AND p.currency = report_currency.code AND p.status::text IN ('PAID', 'COMPLETED') AND p.payment_date >= bounds.start_date AND p.payment_date <= bounds.today) + ${branchDepositSql})::text AS revenue_minor,
            ((SELECT COALESCE(SUM(e.amount_minor), 0) FROM public.admin_expenses e WHERE e.library_id = $1::uuid AND e.branch_id = b.id AND e.deleted_at IS NULL AND e.currency = report_currency.code AND e.status::text = 'APPROVED' AND e.expense_date >= bounds.start_date AND e.expense_date <= bounds.today) + ${branchPayrollSql})::text AS expense_minor,
            (SELECT COALESCE(SUM(rf.refund_amount_minor), 0)::text FROM public.admin_refunds rf WHERE rf.library_id = $1::uuid AND rf.branch_id = b.id AND rf.deleted_at IS NULL AND rf.security_deposit_id IS NULL AND rf.currency = report_currency.code AND rf.status::text IN ('PROCESSED', 'DISBURSED') AND (rf.payment_id IS NULL OR EXISTS (SELECT 1 FROM public.admin_payments ap WHERE ap.id = rf.payment_id AND ap.library_id = $1::uuid AND ap.status::text IN ('PAID', 'COMPLETED') AND ap.deleted_at IS NULL)) AND COALESCE(rf.processed_date, (rf.created_at AT TIME ZONE bounds.tz)::date) >= bounds.start_date AND COALESCE(rf.processed_date, (rf.created_at AT TIME ZONE bounds.tz)::date) <= bounds.today) AS refund_minor
       FROM public.branches b
       CROSS JOIN bounds CROSS JOIN report_currency
      WHERE b.library_id = $1::uuid AND b.deleted_at IS NULL${branchFilterB}
      ORDER BY b.name ASC, b.id ASC
      LIMIT 500`,
    currencyParams,
  )) as AdminDashboardBranchSumSqlRow[];
  const monthlyRows = (await manager.query(
    `${boundsCte},
     ${currencyCte},
     rev AS (
       SELECT month_key, SUM(amt) AS amt FROM (
         SELECT to_char(date_trunc('month', payment_date::timestamp), 'YYYY-MM') AS month_key, COALESCE(SUM(amount_minor + COALESCE(late_fee_minor, 0)), 0) AS amt
           FROM public.admin_payments, bounds, report_currency
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND currency = report_currency.code AND status::text IN ('PAID', 'COMPLETED') AND payment_date >= bounds.start_date AND payment_date <= bounds.today${branchFilter}
          GROUP BY 1
         UNION ALL
         SELECT to_char(date_trunc('month', COALESCE(refunded_date, (updated_at AT TIME ZONE bounds.tz)::date)::timestamp), 'YYYY-MM') AS month_key,
                COALESCE(SUM(CASE WHEN status::text = 'FORFEITED' THEN deposit_amount_minor ELSE deduction_amount_minor END), 0) AS amt
           FROM public.admin_security_deposits, bounds, report_currency
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND currency = report_currency.code AND (status::text = 'FORFEITED' OR (status::text IN ('REFUNDED', 'HELD') AND COALESCE(deduction_amount_minor, 0) > 0)) AND COALESCE(refunded_date, (updated_at AT TIME ZONE bounds.tz)::date) >= bounds.start_date AND COALESCE(refunded_date, (updated_at AT TIME ZONE bounds.tz)::date) <= bounds.today${branchFilter}
          GROUP BY 1
       ) inc GROUP BY 1
     ),
     exp AS (
       SELECT month_key, SUM(amt) AS amt FROM (
         SELECT to_char(date_trunc('month', expense_date::timestamp), 'YYYY-MM') AS month_key, COALESCE(SUM(amount_minor), 0) AS amt
           FROM public.admin_expenses, bounds, report_currency
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND currency = report_currency.code AND status::text = 'APPROVED' AND expense_date >= bounds.start_date AND expense_date <= bounds.today${branchFilter}
          GROUP BY 1
         UNION ALL
         SELECT to_char(date_trunc('month', COALESCE((disbursed_at AT TIME ZONE bounds.tz)::date, to_date(payroll_month || '-01', 'YYYY-MM-DD'))::timestamp), 'YYYY-MM') AS month_key,
                COALESCE(SUM(net_amount_minor), 0) AS amt
           FROM public.admin_staff_payrolls, bounds, report_currency
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND currency = report_currency.code AND status::text = 'DISBURSED' AND COALESCE((disbursed_at AT TIME ZONE bounds.tz)::date, to_date(payroll_month || '-01', 'YYYY-MM-DD')) >= bounds.start_date AND COALESCE((disbursed_at AT TIME ZONE bounds.tz)::date, to_date(payroll_month || '-01', 'YYYY-MM-DD')) <= bounds.today${branchFilter}
          GROUP BY 1
       ) exp_u GROUP BY 1
     ),
     ref AS (
       SELECT to_char(date_trunc('month', COALESCE(ar.processed_date::timestamp, ar.created_at AT TIME ZONE bounds.tz)), 'YYYY-MM') AS month_key, COALESCE(SUM(ar.refund_amount_minor), 0) AS amt
         FROM public.admin_refunds ar, bounds, report_currency
        WHERE ar.library_id = $1::uuid AND ar.deleted_at IS NULL AND ar.security_deposit_id IS NULL AND ar.currency = report_currency.code AND ar.status::text IN ('PROCESSED', 'DISBURSED') AND (ar.payment_id IS NULL OR EXISTS (SELECT 1 FROM public.admin_payments ap WHERE ap.id = ar.payment_id AND ap.library_id = $1::uuid AND ap.status::text IN ('PAID', 'COMPLETED') AND ap.deleted_at IS NULL)) AND COALESCE(ar.processed_date, (ar.created_at AT TIME ZONE bounds.tz)::date) >= bounds.start_date AND COALESCE(ar.processed_date, (ar.created_at AT TIME ZONE bounds.tz)::date) <= bounds.today${branchId ? ` AND ar.branch_id = $3::uuid` : ''}
        GROUP BY 1
     ),
     mem AS (
       SELECT to_char(date_trunc('month', COALESCE(join_date::timestamp, created_at AT TIME ZONE bounds.tz)), 'YYYY-MM') AS month_key, COUNT(*)::int AS cnt
         FROM public.admin_members, bounds
        WHERE library_id = $1::uuid AND deleted_at IS NULL AND COALESCE(join_date, (created_at AT TIME ZONE bounds.tz)::date) >= bounds.start_date AND COALESCE(join_date, (created_at AT TIME ZONE bounds.tz)::date) <= bounds.today${branchFilter}
        GROUP BY 1
     ),
     exited AS (
       SELECT to_char(date_trunc('month', CASE WHEN m.deleted_at IS NOT NULL THEN m.deleted_at AT TIME ZONE bounds.tz WHEN m.status::text = 'EXPIRED' THEN m.expiry_date::timestamp ELSE COALESCE(m.status_changed_at, m.updated_at) AT TIME ZONE bounds.tz END), 'YYYY-MM') AS month_key, COUNT(*)::int AS cnt
         FROM public.admin_members m, bounds
        WHERE m.library_id = $1::uuid AND ((m.deleted_at IS NOT NULL AND (m.deleted_at AT TIME ZONE bounds.tz)::date BETWEEN bounds.start_date AND bounds.today) OR (m.deleted_at IS NULL AND m.status::text = 'EXPIRED' AND m.expiry_date BETWEEN bounds.start_date AND bounds.today) OR (m.deleted_at IS NULL AND m.status::text IN ('SUSPENDED', 'BLOCKED') AND (COALESCE(m.status_changed_at, m.updated_at) AT TIME ZONE bounds.tz)::date BETWEEN bounds.start_date AND bounds.today))${branchFilter}
        GROUP BY 1
     )
     SELECT COALESCE(rev.month_key, exp.month_key, ref.month_key, mem.month_key, exited.month_key) AS month_key,
            COALESCE(rev.amt, 0)::text AS revenue_minor, COALESCE(exp.amt, 0)::text AS expense_minor, COALESCE(ref.amt, 0)::text AS refund_minor,
            COALESCE(mem.cnt, 0)::int AS new_members, COALESCE(exited.cnt, 0)::int AS exited_members
       FROM rev FULL OUTER JOIN exp ON exp.month_key = rev.month_key
       FULL OUTER JOIN ref ON ref.month_key = COALESCE(rev.month_key, exp.month_key)
       FULL OUTER JOIN mem ON mem.month_key = COALESCE(rev.month_key, exp.month_key, ref.month_key)
       FULL OUTER JOIN exited ON exited.month_key = COALESCE(rev.month_key, exp.month_key, ref.month_key, mem.month_key)
      ORDER BY month_key ASC LIMIT 120`,
    currencyParams,
  )) as AdminDashboardMonthlySqlRow[];

  const totals = mapReportTotalsRow(totalsRows[0]);
  return {
    libraryId,
    branchId: branchId ?? null,
    range,
    ...totals,
    shiftOccupancy: shiftRows.map(mapShiftOccupancyRow),
    branchSummary: branchRows.map(mapBranchSummaryReportRow),
    monthlySeries: monthlyRows.map(mapMonthlySeriesRow),
  };
}
