// RESPONSIBILITY: Parameterized SQL repository aggregating revenue, expenses, shift occupancy, branch summary, and student growth.
// FLOW: AdminDashboardReportsService -> AdminDashboardReportsRepository -> PostgreSQL (admin_payments, admin_expenses, admin_members, admin_shifts, admin_seats, branches, rev, exp, mem)

import { Injectable } from '@nestjs/common';

import type { EntityManager } from 'typeorm';
import type {
  AdminDashboardBranchSummaryRow,
  AdminDashboardMonthlySeriesPoint,
  AdminDashboardReportRange,
  AdminDashboardReportsDomain,
  AdminDashboardShiftOccupancyPoint,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-domain/admin-dashboard-reports.domain.js';

interface TotalsRow {
  total_revenue_minor: string;
  total_expense_minor: string;
  currency_code?: string | null;
}

interface ShiftOccRow {
  shift_name: string;
  capacity: number;
  active_members: number;
}

interface BranchSumRow {
  branch_id: string;
  branch_name: string;
  active_members: number;
  occupied_seats: number;
  total_seats: number;
  revenue_minor: string;
  expense_minor: string;
}

interface MonthlyRow {
  month_key: string;
  revenue_minor: string;
  expense_minor: string;
  new_members: number;
  exited_members: number;
}

/**
 * [Scope: TENANT_DB] admin-dashboard-reports.repository implementation.
 */
@Injectable()
export class AdminDashboardReportsRepository {
  private getRangeStartExpression(range: AdminDashboardReportRange): string {
    switch (range) {
      case 'thisMonth':
        return `date_trunc('month', CURRENT_DATE)::date`;
      case 'last3Months':
        return `(date_trunc('month', CURRENT_DATE) - INTERVAL '2 months')::date`;
      case 'thisYear':
        return `date_trunc('year', CURRENT_DATE)::date`;
    }
  }

  async getReports(
    manager: EntityManager,
    libraryId: string,
    range: AdminDashboardReportRange,
    branchId?: string,
  ): Promise<AdminDashboardReportsDomain> {
    const startExpr = this.getRangeStartExpression(range);
    const params: unknown[] = [libraryId];
    let branchFilter = '';
    let branchFilterP = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = ` AND branch_id = $${params.length}::uuid`;
      branchFilterP = ` AND b.id = $${params.length}::uuid`;
    }

    const totalsRows = (await manager.query(
      `SELECT
        (SELECT COALESCE(SUM(amount_minor + COALESCE(late_fee_minor, 0)), 0)::text
           FROM public.admin_payments
          WHERE library_id = $1::uuid AND deleted_at IS NULL
            AND status::text IN ('PAID', 'COMPLETED', 'SUCCESS', 'VERIFIED', 'SETTLED')
            AND payment_date >= ${startExpr}${branchFilter}) AS total_revenue_minor,
        (SELECT COALESCE(SUM(amount_minor), 0)::text
           FROM public.admin_expenses
          WHERE library_id = $1::uuid AND deleted_at IS NULL
            AND status::text <> 'REJECTED'
            AND expense_date >= ${startExpr}${branchFilter}) AS total_expense_minor,
        COALESCE(
          (SELECT currency FROM public.admin_payments WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter} ORDER BY payment_date DESC LIMIT 1),
          (SELECT currency FROM public.admin_expenses WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter} ORDER BY expense_date DESC LIMIT 1),
          'INR'
        ) AS currency_code`,
      params,
    )) as TotalsRow[];

    const tot = totalsRows[0] ?? { total_revenue_minor: '0', total_expense_minor: '0', currency_code: 'INR' };
    const totalRev = BigInt(tot.total_revenue_minor);
    const totalExp = BigInt(tot.total_expense_minor);
    const currencyCode = tot.currency_code || 'INR';

    const shiftRows = (await manager.query(
      `SELECT sh.name AS shift_name,
              COALESCE(SUM(sh.capacity), 0)::int AS capacity,
              (SELECT COUNT(*)::int FROM public.admin_members m
                WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.status::text = 'ACTIVE'
                  AND m.shift_id = sh.id${branchId ? ` AND m.branch_id = $2::uuid` : ''}) AS active_members
         FROM public.admin_shifts sh
        WHERE sh.library_id = $1::uuid AND sh.deleted_at IS NULL AND sh.active = true${branchId ? ` AND sh.branch_id = $2::uuid` : ''}
        GROUP BY sh.id, sh.name
        ORDER BY sh.name ASC
        LIMIT 500`,
      params,
    )) as ShiftOccRow[];

    const shiftOccupancy: AdminDashboardShiftOccupancyPoint[] = shiftRows.map((row) => ({
      shiftName: row.shift_name,
      capacity: row.capacity,
      activeMembers: row.active_members,
      occupancyPct: row.capacity > 0 ? Math.min(100, Math.round((row.active_members * 100) / row.capacity)) : 0,
    }));

    const branchRows = (await manager.query(
      `SELECT b.id AS branch_id,
              b.name AS branch_name,
              (SELECT COUNT(*)::int FROM public.admin_members m WHERE m.library_id = $1::uuid AND m.branch_id = b.id AND m.deleted_at IS NULL AND m.status::text = 'ACTIVE') AS active_members,
              (SELECT COUNT(*)::int FROM public.admin_seats s WHERE s.library_id = $1::uuid AND s.branch_id = b.id AND s.deleted_at IS NULL AND s.status::text IN ('OCCUPIED', 'EXPIRING')) AS occupied_seats,
              (SELECT COUNT(*)::int FROM public.admin_seats s WHERE s.library_id = $1::uuid AND s.branch_id = b.id AND s.deleted_at IS NULL) AS total_seats,
              (SELECT COALESCE(SUM(p.amount_minor + COALESCE(p.late_fee_minor, 0)), 0)::text FROM public.admin_payments p WHERE p.library_id = $1::uuid AND p.branch_id = b.id AND p.deleted_at IS NULL AND p.status::text IN ('PAID', 'COMPLETED', 'SUCCESS', 'VERIFIED', 'SETTLED') AND p.payment_date >= ${startExpr}) AS revenue_minor,
              (SELECT COALESCE(SUM(e.amount_minor), 0)::text FROM public.admin_expenses e WHERE e.library_id = $1::uuid AND e.branch_id = b.id AND e.deleted_at IS NULL AND e.status::text <> 'REJECTED' AND e.expense_date >= ${startExpr}) AS expense_minor
         FROM public.branches b
        WHERE b.library_id = $1::uuid AND b.deleted_at IS NULL${branchFilterP}
        ORDER BY b.name ASC
        LIMIT 500`,
      params,
    )) as BranchSumRow[];

    const branchSummary: AdminDashboardBranchSummaryRow[] = branchRows.map((r) => ({
      branchId: r.branch_id,
      branchName: r.branch_name,
      activeMembers: r.active_members,
      occupiedSeats: r.occupied_seats,
      totalSeats: r.total_seats,
      revenueMinor: r.revenue_minor,
      expenseMinor: r.expense_minor ?? '0',
    }));

    const monthlyRows = (await manager.query(
      `WITH rev AS (
         SELECT to_char(date_trunc('month', payment_date), 'YYYY-MM') AS month_key,
                COALESCE(SUM(amount_minor + COALESCE(late_fee_minor, 0)), 0) AS amt
           FROM public.admin_payments
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PAID', 'COMPLETED', 'SUCCESS', 'VERIFIED', 'SETTLED') AND payment_date >= ${startExpr}${branchFilter}
          GROUP BY 1
       ),
       exp AS (
         SELECT to_char(date_trunc('month', expense_date), 'YYYY-MM') AS month_key,
                COALESCE(SUM(amount_minor), 0) AS amt
           FROM public.admin_expenses
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text <> 'REJECTED' AND expense_date >= ${startExpr}${branchFilter}
          GROUP BY 1
       ),
       mem AS (
         SELECT to_char(date_trunc('month', created_at), 'YYYY-MM') AS month_key,
                COUNT(*)::int AS cnt
           FROM public.admin_members
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND created_at::date >= ${startExpr}${branchFilter}
          GROUP BY 1
       ),
       exited AS (
         SELECT to_char(date_trunc('month', COALESCE(deleted_at, updated_at)), 'YYYY-MM') AS month_key,
                COUNT(*)::int AS cnt
           FROM public.admin_members
          WHERE library_id = $1::uuid
            AND (
              (deleted_at IS NOT NULL AND deleted_at::date >= ${startExpr})
              OR (deleted_at IS NULL AND status::text IN ('EXPIRED', 'SUSPENDED', 'BLOCKED') AND updated_at::date >= ${startExpr})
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
      params,
    )) as MonthlyRow[];

    const monthlySeries: AdminDashboardMonthlySeriesPoint[] = monthlyRows.map((r) => ({
      month: r.month_key,
      revenueMinor: r.revenue_minor,
      expenseMinor: r.expense_minor,
      newMembers: r.new_members,
      exitedMembers: r.exited_members ?? 0,
    }));

    return {
      libraryId,
      branchId: branchId ?? null,
      range,
      currencyCode,
      totalRevenueMinor: totalRev.toString(),
      totalExpenseMinor: totalExp.toString(),
      netProfitMinor: (totalRev - totalExp).toString(),
      shiftOccupancy,
      branchSummary,
      monthlySeries,
    };
  }
}
