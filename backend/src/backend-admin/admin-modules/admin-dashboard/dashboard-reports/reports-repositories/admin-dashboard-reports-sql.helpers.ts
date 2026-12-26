// RESPONSIBILITY: Pure tenant-timezone CTE builder helper for dashboard reports.
// FLOW: read.repository.ts -> admin-dashboard-reports-sql.helpers.ts -> parameterized SQL CTE fragment

import type { AdminDashboardReportRange } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-domain/admin-dashboard-reports.domain.js';

export function buildReportsBoundsCte(range: AdminDashboardReportRange): string {
  let startExpr: string;
  switch (range) {
    case 'thisMonth':
      startExpr = `date_trunc('month', (NOW() AT TIME ZONE tenant_tz.tz))::date`;
      break;
    case 'last3Months':
      startExpr = `(date_trunc('month', (NOW() AT TIME ZONE tenant_tz.tz)) - INTERVAL '2 months')::date`;
      break;
    case 'thisYear':
      startExpr = `date_trunc('year', (NOW() AT TIME ZONE tenant_tz.tz))::date`;
      break;
  }
  return `WITH tenant_tz AS (
  SELECT COALESCE(
    (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
    $2::text
  ) AS tz
),
bounds AS (
  SELECT tenant_tz.tz, ${startExpr} AS start_date, (NOW() AT TIME ZONE tenant_tz.tz)::date AS today FROM tenant_tz
)`;
}

export function buildReportsCurrencyCte(branchFilter: string, currencyIdx: number): string {
  return `report_currency AS (
  SELECT COALESCE(
    (SELECT currency FROM public.admin_payments WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PAID', 'COMPLETED')${branchFilter} ORDER BY payment_date DESC, created_at DESC, id DESC LIMIT 1),
    (SELECT currency FROM public.admin_expenses WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'APPROVED'${branchFilter} ORDER BY expense_date DESC, created_at DESC, id DESC LIMIT 1),
    (SELECT currency FROM public.admin_staff_payrolls WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'DISBURSED'${branchFilter} ORDER BY COALESCE(disbursed_at, created_at) DESC, id DESC LIMIT 1),
    (SELECT currency FROM public.admin_security_deposits CROSS JOIN tenant_tz WHERE library_id = $1::uuid AND deleted_at IS NULL AND (status::text = 'FORFEITED' OR (status::text = 'REFUNDED' AND deduction_amount_minor > 0))${branchFilter} ORDER BY COALESCE(refunded_date, (updated_at AT TIME ZONE tenant_tz.tz)::date) DESC, updated_at DESC, id DESC LIMIT 1),
    (SELECT currency FROM public.admin_refunds CROSS JOIN tenant_tz WHERE library_id = $1::uuid AND deleted_at IS NULL AND security_deposit_id IS NULL AND status::text IN ('PROCESSED', 'DISBURSED')${branchFilter} ORDER BY COALESCE(processed_date, (created_at AT TIME ZONE tenant_tz.tz)::date) DESC, created_at DESC, id DESC LIMIT 1),
    $${currencyIdx}::text
  ) AS code
)`;
}

export function buildDepositIncomeSubquery(branchCond: string): string {
  return `(SELECT COALESCE(SUM(CASE WHEN sd.status::text = 'FORFEITED' THEN sd.deposit_amount_minor ELSE sd.deduction_amount_minor END), 0)
    FROM public.admin_security_deposits sd
   WHERE sd.library_id = $1::uuid AND sd.deleted_at IS NULL AND sd.currency = report_currency.code
     AND (sd.status::text = 'FORFEITED' OR (sd.status::text = 'REFUNDED' AND sd.deduction_amount_minor > 0))
     AND COALESCE(sd.refunded_date, (sd.updated_at AT TIME ZONE bounds.tz)::date) >= bounds.start_date
     AND COALESCE(sd.refunded_date, (sd.updated_at AT TIME ZONE bounds.tz)::date) <= bounds.today${branchCond})`;
}

export function buildPayrollExpenseSubquery(branchCond: string): string {
  return `(SELECT COALESCE(SUM(sp.net_amount_minor), 0)
    FROM public.admin_staff_payrolls sp
   WHERE sp.library_id = $1::uuid AND sp.deleted_at IS NULL AND sp.currency = report_currency.code
     AND sp.status::text = 'DISBURSED'
     AND COALESCE((sp.disbursed_at AT TIME ZONE bounds.tz)::date, to_date(sp.payroll_month || '-01', 'YYYY-MM-DD')) >= bounds.start_date
     AND COALESCE((sp.disbursed_at AT TIME ZONE bounds.tz)::date, to_date(sp.payroll_month || '-01', 'YYYY-MM-DD')) <= bounds.today${branchCond})`;
}
