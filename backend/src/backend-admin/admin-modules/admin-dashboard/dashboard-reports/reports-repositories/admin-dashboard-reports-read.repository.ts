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
import { buildReportsBoundsCte } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-repositories/admin-dashboard-reports-sql.helpers.js';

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
  const totalsParams: unknown[] = [...baseParams, ADMIN_DASHBOARD_REPORTS_DEFAULT_CURRENCY];
  const currencyIdx = totalsParams.length;

  const [totalsRows, shiftRows, branchRows, monthlyRows] = await Promise.all([
    manager.query(
      `${boundsCte}
       SELECT
         (SELECT COALESCE(SUM(amount_minor + COALESCE(late_fee_minor, 0)), 0)::text
            FROM public.admin_payments
           WHERE library_id = $1::uuid AND deleted_at IS NULL
             AND status::text IN ('PAID', 'COMPLETED', 'SUCCESS', 'VERIFIED', 'SETTLED')
             AND payment_date >= bounds.start_date${branchFilter}) AS total_revenue_minor,
         (SELECT COALESCE(SUM(amount_minor), 0)::text
            FROM public.admin_expenses
           WHERE library_id = $1::uuid AND deleted_at IS NULL
             AND status::text = 'APPROVED'
             AND expense_date >= bounds.start_date${branchFilter}) AS total_expense_minor,
         (SELECT COALESCE(SUM(refund_amount_minor), 0)::text
            FROM public.admin_refunds
           WHERE library_id = $1::uuid AND deleted_at IS NULL
             AND status::text IN ('PROCESSED', 'DISBURSED')
             AND processed_date >= bounds.start_date${branchFilter}) AS total_refund_minor,
         COALESCE(
           (SELECT currency FROM public.admin_payments WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter} ORDER BY payment_date DESC LIMIT 1),
           (SELECT currency FROM public.admin_expenses WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter} ORDER BY expense_date DESC LIMIT 1),
           $${currencyIdx}::text
         ) AS currency_code
       FROM bounds`,
      totalsParams,
    ) as Promise<AdminDashboardTotalsSqlRow[]>,
    manager.query(
      `SELECT sh.name AS shift_name,
              COALESCE(sh.capacity, 0)::int AS capacity,
              (SELECT COUNT(*)::int FROM public.admin_members m
                WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.status::text = 'ACTIVE'
                  AND m.shift_id = sh.id${branchFilterShift}) AS active_members
         FROM public.admin_shifts sh
        WHERE sh.library_id = $1::uuid AND sh.deleted_at IS NULL AND sh.active = true${branchId ? ` AND sh.branch_id = $2::uuid` : ''}
        ORDER BY sh.name ASC, sh.id ASC
        LIMIT 500`,
      shiftParams,
    ) as Promise<AdminDashboardShiftOccSqlRow[]>,
    manager.query(
      `${boundsCte}
       SELECT b.id AS branch_id,
              b.name AS branch_name,
              (SELECT COUNT(*)::int FROM public.admin_members m WHERE m.library_id = $1::uuid AND m.branch_id = b.id AND m.deleted_at IS NULL AND m.status::text = 'ACTIVE') AS active_members,
              (SELECT COUNT(*)::int FROM public.admin_seats s WHERE s.library_id = $1::uuid AND s.branch_id = b.id AND s.deleted_at IS NULL AND s.status::text IN ('OCCUPIED', 'EXPIRING')) AS occupied_seats,
              (SELECT COUNT(*)::int FROM public.admin_seats s WHERE s.library_id = $1::uuid AND s.branch_id = b.id AND s.deleted_at IS NULL) AS total_seats,
              (SELECT COALESCE(SUM(p.amount_minor + COALESCE(p.late_fee_minor, 0)), 0)::text FROM public.admin_payments p WHERE p.library_id = $1::uuid AND p.branch_id = b.id AND p.deleted_at IS NULL AND p.status::text IN ('PAID', 'COMPLETED', 'SUCCESS', 'VERIFIED', 'SETTLED') AND p.payment_date >= bounds.start_date) AS revenue_minor,
              (SELECT COALESCE(SUM(e.amount_minor), 0)::text FROM public.admin_expenses e WHERE e.library_id = $1::uuid AND e.branch_id = b.id AND e.deleted_at IS NULL AND e.status::text = 'APPROVED' AND e.expense_date >= bounds.start_date) AS expense_minor,
              (SELECT COALESCE(SUM(rf.refund_amount_minor), 0)::text FROM public.admin_refunds rf WHERE rf.library_id = $1::uuid AND rf.branch_id = b.id AND rf.deleted_at IS NULL AND rf.status::text IN ('PROCESSED', 'DISBURSED') AND rf.processed_date >= bounds.start_date) AS refund_minor
         FROM public.branches b
         CROSS JOIN bounds
        WHERE b.library_id = $1::uuid AND b.deleted_at IS NULL${branchFilterB}
        ORDER BY b.name ASC, b.id ASC
        LIMIT 500`,
      baseParams,
    ) as Promise<AdminDashboardBranchSumSqlRow[]>,
    manager.query(
      `${boundsCte},
       rev AS (
         SELECT to_char(date_trunc('month', payment_date::timestamp), 'YYYY-MM') AS month_key,
                COALESCE(SUM(amount_minor + COALESCE(late_fee_minor, 0)), 0) AS amt
           FROM public.admin_payments, bounds
          WHERE library_id = $1::uuid AND deleted_at IS NULL
            AND status::text IN ('PAID', 'COMPLETED', 'SUCCESS', 'VERIFIED', 'SETTLED')
            AND payment_date >= bounds.start_date${branchFilter}
          GROUP BY 1
       ),
       exp AS (
         SELECT to_char(date_trunc('month', expense_date::timestamp), 'YYYY-MM') AS month_key,
                COALESCE(SUM(amount_minor), 0) AS amt
           FROM public.admin_expenses, bounds
          WHERE library_id = $1::uuid AND deleted_at IS NULL
            AND status::text = 'APPROVED'
            AND expense_date >= bounds.start_date${branchFilter}
          GROUP BY 1
       ),
       mem AS (
         SELECT to_char(date_trunc('month', created_at AT TIME ZONE bounds.tz), 'YYYY-MM') AS month_key,
                COUNT(*)::int AS cnt
           FROM public.admin_members, bounds
          WHERE library_id = $1::uuid AND deleted_at IS NULL
            AND (created_at AT TIME ZONE bounds.tz)::date >= bounds.start_date${branchFilter}
          GROUP BY 1
       ),
       exited AS (
         SELECT to_char(date_trunc('month', COALESCE(deleted_at, updated_at) AT TIME ZONE bounds.tz), 'YYYY-MM') AS month_key,
                COUNT(*)::int AS cnt
           FROM public.admin_members, bounds
          WHERE library_id = $1::uuid
            AND (
              (deleted_at IS NOT NULL AND (deleted_at AT TIME ZONE bounds.tz)::date >= bounds.start_date)
              OR (deleted_at IS NULL AND status::text IN ('EXPIRED', 'SUSPENDED', 'BLOCKED') AND (updated_at AT TIME ZONE bounds.tz)::date >= bounds.start_date)
            )${branchFilter}
          GROUP BY 1
       )
       SELECT COALESCE(rev.month_key, exp.month_key, mem.month_key, exited.month_key) AS month_key,
              COALESCE(rev.amt, 0)::text AS revenue_minor,
              COALESCE(exp.amt, 0)::text AS expense_minor,
              COALESCE(mem.cnt, 0)::int AS new_members,
              COALESCE(exited.cnt, 0)::int AS exited_members
         FROM rev
         FULL OUTER JOIN exp ON exp.month_key = rev.month_key
         FULL OUTER JOIN mem ON mem.month_key = COALESCE(rev.month_key, exp.month_key)
         FULL OUTER JOIN exited ON exited.month_key = COALESCE(rev.month_key, exp.month_key, mem.month_key)
        ORDER BY month_key ASC`,
      baseParams,
    ) as Promise<AdminDashboardMonthlySqlRow[]>,
  ]);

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
