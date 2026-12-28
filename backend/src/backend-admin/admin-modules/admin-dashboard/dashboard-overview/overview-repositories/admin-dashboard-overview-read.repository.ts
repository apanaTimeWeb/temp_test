// RESPONSIBILITY: Parameterized tenant-timezone-aware read SQL queries for dashboard overview and branch leaderboard.
// FLOW: AdminDashboardOverviewRepository -> read.repository.ts -> PostgreSQL

import {
  ADMIN_DASHBOARD_DEFAULT_CURRENCY,
  ADMIN_DASHBOARD_DEFAULT_TIMEZONE,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-constants/admin-dashboard-overview.constants.js';
import {
  mapBranchSummarySqlRowToDomain,
  mapOverviewSqlRowToDomain,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-mappers/admin-dashboard-overview.mapper.js';
import {
  bindDashboardDateWindow,
  buildDateWindowPredicate,
  TENANT_TODAY_CTE,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-repositories/admin-dashboard-overview-sql.helpers.js';

import type { EntityManager } from 'typeorm';
import type { AdminDashboardOverviewDomain } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-domain/admin-dashboard-overview.domain.js';
import type {
  AdminDashboardBranchSummaryResult,
  AdminDashboardBranchSummarySqlRow,
  AdminDashboardOverviewSqlRow,
  DashboardWindowOptions,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-types/admin-dashboard-overview.types.js';

export async function queryAdminDashboardOverview(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
  opts?: DashboardWindowOptions,
  actorId?: string,
): Promise<AdminDashboardOverviewDomain> {
  const params: unknown[] = [libraryId, ADMIN_DASHBOARD_DEFAULT_TIMEZONE, ADMIN_DASHBOARD_DEFAULT_CURRENCY];
  const branchFilter = branchId ? ` AND branch_id = $4::uuid` : '';
  const memberBranchFilter = branchId ? ` AND m.branch_id = $4::uuid` : '';
  const promiseBranchFilter = branchId ? ` AND p.branch_id = $4::uuid` : '';
  if (branchId) {
    params.push(branchId);
  }
  const bindings = bindDashboardDateWindow(opts, params);
  const payDateFilter = buildDateWindowPredicate('payment_date', opts?.range, bindings);
  const expDateFilter = buildDateWindowPredicate('expense_date', opts?.range, bindings);
  const payrollDateFilter = buildDateWindowPredicate(
    "COALESCE((disbursed_at AT TIME ZONE bounds.tz)::date, to_date(payroll_month || '-01', 'YYYY-MM-DD'))",
    opts?.range,
    bindings,
  );
  const refDateFilter = buildDateWindowPredicate('COALESCE(ar.processed_date, (ar.created_at AT TIME ZONE bounds.tz)::date)', opts?.range, bindings);
  const depDateFilter = buildDateWindowPredicate('COALESCE(sd.refunded_date, (sd.updated_at AT TIME ZONE bounds.tz)::date)', opts?.range, bindings);
  const notifBranchFilter = branchId ? ` AND (n.branch_id IS NULL OR n.branch_id = $4::uuid)` : '';
  let notifUnreadSql = `(SELECT COUNT(*)::int FROM public.admin_notifications n WHERE n.library_id = $1::uuid AND n.deleted_at IS NULL AND n.is_read = false AND COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["ADMIN"]'::jsonb${notifBranchFilter}) AS unread_notifications`;
  if (actorId) {
    params.push(actorId);
    const actorIdx = params.length;
    notifUnreadSql = `(SELECT COUNT(*)::int FROM public.admin_notifications n LEFT JOIN public.admin_notification_reads nr ON nr.notification_id = n.id AND nr.library_id = $1::uuid AND nr.user_id = $${actorIdx}::uuid WHERE n.library_id = $1::uuid AND n.deleted_at IS NULL AND nr.dismissed_at IS NULL AND COALESCE(nr.is_read, n.is_read) = false AND COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["ADMIN"]'::jsonb${notifBranchFilter}) AS unread_notifications`;
  }

  const rows = (await manager.query(
    `${TENANT_TODAY_CTE},
     dashboard_currency AS (
       SELECT COALESCE(
         (SELECT currency FROM public.admin_payments WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PAID', 'COMPLETED')${branchFilter} GROUP BY currency ORDER BY COUNT(*) DESC, SUM(amount_minor) DESC, currency ASC LIMIT 1),
         (SELECT currency FROM public.admin_expenses WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'APPROVED'${branchFilter} GROUP BY currency ORDER BY COUNT(*) DESC, SUM(amount_minor) DESC, currency ASC LIMIT 1),
         (SELECT currency FROM public.admin_staff_payrolls WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'DISBURSED'${branchFilter} GROUP BY currency ORDER BY COUNT(*) DESC, SUM(net_amount_minor) DESC, currency ASC LIMIT 1),
         (SELECT currency FROM public.admin_security_deposits WHERE library_id = $1::uuid AND deleted_at IS NULL AND (status::text = 'FORFEITED' OR (status::text IN ('REFUNDED', 'HELD') AND COALESCE(deduction_amount_minor, 0) > 0))${branchFilter} GROUP BY currency ORDER BY COUNT(*) DESC, currency ASC LIMIT 1),
         (SELECT currency FROM public.admin_refunds WHERE library_id = $1::uuid AND deleted_at IS NULL AND security_deposit_id IS NULL AND status::text IN ('PROCESSED', 'DISBURSED')${branchFilter} GROUP BY currency ORDER BY COUNT(*) DESC, currency ASC LIMIT 1),
         (SELECT currency FROM public.admin_members WHERE library_id = $1::uuid AND deleted_at IS NULL AND due_fee_minor > 0${branchFilter} GROUP BY currency ORDER BY COUNT(*) DESC, currency ASC LIMIT 1),
         (SELECT currency FROM public.manager_payment_promises WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PENDING', 'OVERDUE') AND promised_amount_minor > 0${branchFilter} GROUP BY currency ORDER BY COUNT(*) DESC, currency ASC LIMIT 1),
         $3::text
       ) AS code
     )
     SELECT
       (SELECT COUNT(*)::int FROM public.branches b
          LEFT JOIN public.admin_branch_settings settings
            ON settings.branch_id = b.id AND settings.library_id = b.library_id AND settings.deleted_at IS NULL
         WHERE b.library_id = $1::uuid AND b.deleted_at IS NULL
           AND upper(COALESCE(settings.status::text, b.status::text)) = 'ACTIVE'${branchId ? ' AND b.id = $4::uuid' : ''}) AS operating_branches,
       (SELECT COUNT(*)::int FROM public.admin_members WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}) AS total_members,
       (SELECT COUNT(*)::int FROM public.admin_members WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE'${branchFilter}) AS active_members,
       (SELECT COUNT(*)::int FROM public.admin_members WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE' AND expiry_date BETWEEN bounds.today AND (bounds.today + 7)${branchFilter}) AS expiring_members,
       (SELECT COUNT(*)::int FROM public.admin_seats WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}) AS total_seats,
       (SELECT COUNT(*)::int FROM public.admin_seats WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('OCCUPIED', 'EXPIRING')${branchFilter}) AS occupied_seats,
       (SELECT COUNT(*)::int FROM public.admin_seats WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'FREE'${branchFilter}) AS free_seats,
       (SELECT COUNT(*)::int FROM public.admin_seats WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('MAINTENANCE', 'BROKEN')${branchFilter}) AS maintenance_seats,
       (SELECT COUNT(*)::int FROM public.admin_lockers WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}) AS total_lockers,
       (SELECT COUNT(*)::int FROM public.admin_lockers WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'OCCUPIED'${branchFilter}) AS occupied_lockers,
       (SELECT (COALESCE((SELECT SUM(amount_minor + COALESCE(late_fee_minor, 0)) FROM public.admin_payments WHERE library_id = $1::uuid AND deleted_at IS NULL AND currency = dashboard_currency.code AND status::text IN ('PAID', 'COMPLETED')${payDateFilter}${branchFilter}), 0) + COALESCE((SELECT SUM(CASE WHEN sd.status::text = 'FORFEITED' THEN sd.deposit_amount_minor ELSE sd.deduction_amount_minor END) FROM public.admin_security_deposits sd WHERE sd.library_id = $1::uuid AND sd.deleted_at IS NULL AND sd.currency = dashboard_currency.code AND (sd.status::text = 'FORFEITED' OR (sd.status::text IN ('REFUNDED', 'HELD') AND COALESCE(sd.deduction_amount_minor, 0) > 0))${depDateFilter}${branchId ? ' AND sd.branch_id = $4::uuid' : ''}), 0) - COALESCE((SELECT SUM(ar.refund_amount_minor) FROM public.admin_refunds ar WHERE ar.library_id = $1::uuid AND ar.deleted_at IS NULL AND ar.security_deposit_id IS NULL AND ar.currency = dashboard_currency.code AND ar.status::text IN ('PROCESSED', 'DISBURSED') AND (ar.payment_id IS NULL OR EXISTS (SELECT 1 FROM public.admin_payments ap WHERE ap.id = ar.payment_id AND ap.library_id = $1::uuid AND ap.status::text IN ('PAID', 'COMPLETED') AND ap.deleted_at IS NULL)) AND COALESCE(ar.processed_date, (ar.created_at AT TIME ZONE bounds.tz)::date) <= bounds.today${refDateFilter}${branchId ? ' AND ar.branch_id = $4::uuid' : ''}), 0))::text) AS monthly_revenue_minor,
       (SELECT (COALESCE((SELECT SUM(amount_minor) FROM public.admin_expenses WHERE library_id = $1::uuid AND deleted_at IS NULL AND currency = dashboard_currency.code AND status::text = 'APPROVED'${expDateFilter}${branchFilter}), 0) + COALESCE((SELECT SUM(net_amount_minor) FROM public.admin_staff_payrolls WHERE library_id = $1::uuid AND deleted_at IS NULL AND currency = dashboard_currency.code AND status::text = 'DISBURSED'${payrollDateFilter}${branchFilter}), 0))::text) AS monthly_expense_minor,
       (SELECT (
         COALESCE((SELECT SUM(m.due_fee_minor) FROM public.admin_members m WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.due_fee_minor > 0 AND m.currency = dashboard_currency.code${memberBranchFilter}), 0)
         + COALESCE((
           SELECT SUM(GREATEST(0, p_open.promised_total - CASE WHEN m.currency = dashboard_currency.code THEN COALESCE(m.due_fee_minor, 0) ELSE 0 END))
             FROM (
               SELECT p.member_id, p.branch_id, SUM(p.promised_amount_minor) AS promised_total
                 FROM public.manager_payment_promises p
                WHERE p.library_id = $1::uuid AND p.deleted_at IS NULL
                  AND p.status::text IN ('PENDING', 'OVERDUE')
                  AND p.promised_amount_minor > 0
                  AND p.currency = dashboard_currency.code${promiseBranchFilter}
                GROUP BY p.member_id, p.branch_id
             ) p_open
             INNER JOIN public.admin_members m
               ON m.id = p_open.member_id AND m.library_id = $1::uuid AND m.branch_id = p_open.branch_id AND m.deleted_at IS NULL
         ), 0)
       )::text) AS pending_dues_minor,
       (SELECT COUNT(*)::int FROM public.admin_complaints WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text <> 'RESOLVED'${branchFilter}) AS open_complaints,
       (SELECT COUNT(*)::int FROM public.admin_enquiries WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('NEW', 'FOLLOW_UP', 'VISITED')${branchFilter}) AS open_enquiries,
       ${notifUnreadSql},
       dashboard_currency.code AS currency
     FROM bounds CROSS JOIN dashboard_currency`,
    params,
  )) as AdminDashboardOverviewSqlRow[];

  return mapOverviewSqlRowToDomain(rows[0], libraryId, branchId);
}

export async function queryAdminDashboardBranchSummary(
  manager: EntityManager,
  libraryId: string,
  opts: DashboardWindowOptions = { range: 'this_month' },
  branchId?: string,
): Promise<AdminDashboardBranchSummaryResult> {
  const params: unknown[] = [libraryId, ADMIN_DASHBOARD_DEFAULT_TIMEZONE, ADMIN_DASHBOARD_DEFAULT_CURRENCY];
  let branchFilter = '';
  if (branchId) {
    params.push(branchId);
    branchFilter = ` AND b.id = $${params.length}::uuid`;
  }
  const bindings = bindDashboardDateWindow(opts, params);
  const payDateFilter = buildDateWindowPredicate('p.payment_date', opts.range, bindings);
  const expDateFilter = buildDateWindowPredicate('e.expense_date', opts.range, bindings);
  const payrollDateFilter = buildDateWindowPredicate(
    "COALESCE((sp.disbursed_at AT TIME ZONE bounds.tz)::date, to_date(sp.payroll_month || '-01', 'YYYY-MM-DD'))",
    opts.range,
    bindings,
  );
  const refDateFilter = buildDateWindowPredicate('COALESCE(rf.processed_date, (rf.created_at AT TIME ZONE bounds.tz)::date)', opts.range, bindings);
  const depDateFilter = buildDateWindowPredicate('COALESCE(sd.refunded_date, (sd.updated_at AT TIME ZONE bounds.tz)::date)', opts.range, bindings);
  const branchCurrencyExpr = `COALESCE((SELECT currency FROM public.admin_payments WHERE library_id = $1::uuid AND branch_id = b.id AND deleted_at IS NULL AND status::text IN ('PAID', 'COMPLETED') GROUP BY currency ORDER BY COUNT(*) DESC, SUM(amount_minor) DESC, currency ASC LIMIT 1), (SELECT currency FROM public.admin_expenses WHERE library_id = $1::uuid AND branch_id = b.id AND deleted_at IS NULL AND status::text = 'APPROVED' GROUP BY currency ORDER BY COUNT(*) DESC, SUM(amount_minor) DESC, currency ASC LIMIT 1), (SELECT currency FROM public.admin_staff_payrolls WHERE library_id = $1::uuid AND branch_id = b.id AND deleted_at IS NULL AND status::text = 'DISBURSED' GROUP BY currency ORDER BY COUNT(*) DESC, SUM(net_amount_minor) DESC, currency ASC LIMIT 1), (SELECT currency FROM public.admin_security_deposits WHERE library_id = $1::uuid AND branch_id = b.id AND deleted_at IS NULL AND (status::text = 'FORFEITED' OR (status::text IN ('REFUNDED', 'HELD') AND COALESCE(deduction_amount_minor, 0) > 0)) GROUP BY currency ORDER BY COUNT(*) DESC, currency ASC LIMIT 1), (SELECT currency FROM public.admin_refunds WHERE library_id = $1::uuid AND branch_id = b.id AND deleted_at IS NULL AND security_deposit_id IS NULL AND status::text IN ('PROCESSED', 'DISBURSED') GROUP BY currency ORDER BY COUNT(*) DESC, currency ASC LIMIT 1), $3::text)`;

  const rows = (await manager.query(
    `${TENANT_TODAY_CTE}
     SELECT b.id::text AS branch_id,
            b.name AS branch_name,
            b.city AS city,
            COALESCE(NULLIF(TRIM(abs.manager_name), ''), (SELECT st.name FROM public.admin_staff st WHERE st.library_id = b.library_id AND st.branch_id = b.id AND st.status::text = 'ACTIVE' AND st.deleted_at IS NULL AND LOWER(COALESCE(st.role_label, '')) LIKE '%manager%' ORDER BY st.created_at ASC LIMIT 1)) AS manager_name,
            (SELECT COUNT(*)::int FROM public.admin_members m WHERE m.library_id = $1::uuid AND m.branch_id = b.id AND m.deleted_at IS NULL AND m.status::text = 'ACTIVE') AS active_members,
            (SELECT COALESCE(ROUND(COUNT(*) FILTER (WHERE sub_cnt >= 2) * 100.0 / NULLIF(COUNT(*), 0)), 0)::int
               FROM (SELECT p.member_id, COUNT(DISTINCT COALESCE(p.period_start, date_trunc('month', p.payment_date::timestamp)::date)) AS sub_cnt
                       FROM public.admin_payments p
                      WHERE p.library_id = $1::uuid AND p.branch_id = b.id AND p.deleted_at IS NULL
                        AND p.status::text IN ('PAID', 'COMPLETED')
                        AND p.member_id IN (
                          SELECT DISTINCT pm.member_id
                            FROM public.admin_payments pm
                           WHERE pm.library_id = $1::uuid AND pm.branch_id = b.id AND pm.deleted_at IS NULL
                             AND pm.status::text IN ('PAID', 'COMPLETED')${payDateFilter.replaceAll('p.payment_date', 'pm.payment_date')}
                        )
                      GROUP BY p.member_id) pay_counts) AS renewal_rate,
            (SELECT COUNT(*)::int FROM public.admin_seats s WHERE s.library_id = $1::uuid AND s.branch_id = b.id AND s.deleted_at IS NULL AND s.status::text IN ('OCCUPIED', 'EXPIRING')) AS occupied_seats,
            (SELECT COUNT(*)::int FROM public.admin_seats s WHERE s.library_id = $1::uuid AND s.branch_id = b.id AND s.deleted_at IS NULL) AS total_seats,
            (SELECT (COALESCE((SELECT SUM(p.amount_minor + COALESCE(p.late_fee_minor, 0)) FROM public.admin_payments p WHERE p.library_id = $1::uuid AND p.branch_id = b.id AND p.deleted_at IS NULL AND p.status::text IN ('PAID', 'COMPLETED') AND p.currency = ${branchCurrencyExpr}${payDateFilter}), 0) + COALESCE((SELECT SUM(CASE WHEN sd.status::text = 'FORFEITED' THEN sd.deposit_amount_minor ELSE sd.deduction_amount_minor END) FROM public.admin_security_deposits sd WHERE sd.library_id = $1::uuid AND sd.branch_id = b.id AND sd.deleted_at IS NULL AND sd.currency = ${branchCurrencyExpr} AND (sd.status::text = 'FORFEITED' OR (sd.status::text IN ('REFUNDED', 'HELD') AND COALESCE(sd.deduction_amount_minor, 0) > 0))${depDateFilter}), 0) - COALESCE((SELECT SUM(rf.refund_amount_minor) FROM public.admin_refunds rf WHERE rf.library_id = $1::uuid AND rf.branch_id = b.id AND rf.deleted_at IS NULL AND rf.security_deposit_id IS NULL AND rf.status::text IN ('PROCESSED', 'DISBURSED') AND rf.currency = ${branchCurrencyExpr} AND (rf.payment_id IS NULL OR EXISTS (SELECT 1 FROM public.admin_payments ap WHERE ap.id = rf.payment_id AND ap.library_id = $1::uuid AND ap.status::text IN ('PAID', 'COMPLETED') AND ap.deleted_at IS NULL)) AND COALESCE(rf.processed_date, (rf.created_at AT TIME ZONE bounds.tz)::date) <= bounds.today${refDateFilter}), 0))::text) AS revenue_minor,
            (SELECT (COALESCE((SELECT SUM(e.amount_minor) FROM public.admin_expenses e WHERE e.library_id = $1::uuid AND e.branch_id = b.id AND e.deleted_at IS NULL AND e.status::text = 'APPROVED' AND e.currency = ${branchCurrencyExpr}${expDateFilter}), 0) + COALESCE((SELECT SUM(sp.net_amount_minor) FROM public.admin_staff_payrolls sp WHERE sp.library_id = $1::uuid AND sp.branch_id = b.id AND sp.deleted_at IS NULL AND sp.status::text = 'DISBURSED' AND sp.currency = ${branchCurrencyExpr}${payrollDateFilter}), 0))::text) AS expenses_minor,
            (SELECT COUNT(*)::int FROM public.admin_complaints c WHERE c.library_id = $1::uuid AND c.branch_id = b.id AND c.deleted_at IS NULL AND c.status::text <> 'RESOLVED') AS open_complaints,
            ${branchCurrencyExpr} AS currency
       FROM public.branches b
       CROSS JOIN bounds
       LEFT JOIN public.admin_branch_settings abs ON abs.branch_id = b.id AND abs.library_id = b.library_id AND abs.deleted_at IS NULL
      WHERE b.library_id = $1::uuid AND b.deleted_at IS NULL${branchFilter}
      ORDER BY b.name ASC, b.id ASC
      LIMIT 500`,
    params,
  )) as AdminDashboardBranchSummarySqlRow[];

  return {
    currency: rows[0]?.currency?.trim() || ADMIN_DASHBOARD_DEFAULT_CURRENCY,
    branchSummary: rows.map(mapBranchSummarySqlRowToDomain),
  };
}
