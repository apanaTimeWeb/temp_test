// RESPONSIBILITY: Parameterized SQL repository aggregating real-time dashboard overview KPIs.
// FLOW: AdminDashboardOverviewService -> AdminDashboardOverviewRepository -> PostgreSQL (admin_members, admin_seats, admin_lockers, admin_payments, admin_expenses, admin_complaints, admin_enquiries, admin_notifications)

import { Injectable } from '@nestjs/common';

import type { EntityManager } from 'typeorm';
import type { AdminDashboardOverviewDomain } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-domain/admin-dashboard-overview.domain.js';

interface OverviewSqlRow {
  total_members: number;
  active_members: number;
  expiring_members: number;
  total_seats: number;
  occupied_seats: number;
  free_seats: number;
  maintenance_seats: number;
  total_lockers: number;
  occupied_lockers: number;
  monthly_revenue_minor: string;
  monthly_expense_minor: string;
  pending_dues_minor: string;
  open_complaints: number;
  open_enquiries: number;
  unread_notifications: number;
  currency?: string | null;
}

export interface DashboardWindowOptions {
  range?: string;
  startDate?: string;
  endDate?: string;
}

function buildDateWindowPredicate(
  colName: string,
  opts: DashboardWindowOptions | undefined,
  params: unknown[],
): string {
  const range = opts?.range ?? 'this_month';
  if (range === 'today') {
    return ` AND ${colName}::date = CURRENT_DATE`;
  }
  if (range === 'this_week') {
    return ` AND ${colName}::date >= date_trunc('week', CURRENT_DATE)::date AND ${colName}::date <= CURRENT_DATE`;
  }
  if (range === 'last3Months') {
    return ` AND ${colName}::date >= (date_trunc('month', CURRENT_DATE) - INTERVAL '2 months')::date`;
  }
  if (range === 'thisYear') {
    return ` AND ${colName}::date >= date_trunc('year', CURRENT_DATE)::date`;
  }
  if (range === 'custom' && (opts?.startDate || opts?.endDate)) {
    let sql = '';
    if (opts.startDate) {
      params.push(opts.startDate);
      sql += ` AND ${colName}::date >= $${params.length}::date`;
    }
    if (opts.endDate) {
      params.push(opts.endDate);
      sql += ` AND ${colName}::date <= $${params.length}::date`;
    }
    return sql;
  }
  return ` AND date_trunc('month', ${colName}) = date_trunc('month', CURRENT_DATE)`;
}

/**
 * [Scope: TENANT_DB] admin-dashboard-overview.repository implementation.
 */
@Injectable()
export class AdminDashboardOverviewRepository {
  /**
   * @description Executes getOverview operation.
   * @returns Promise resolving to the operation result.
   */
  async getOverview(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    opts?: DashboardWindowOptions,
  ): Promise<AdminDashboardOverviewDomain> {
    const params: unknown[] = [libraryId];
    let branchFilter = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = ` AND branch_id = $${params.length}::uuid`;
    }
    const payDateFilter = buildDateWindowPredicate('payment_date', opts, params);
    const expDateFilter = buildDateWindowPredicate('expense_date', opts, params);

    const rows = (await manager.query(
      `SELECT
        (SELECT COUNT(*)::int FROM public.admin_members WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}) AS total_members,
        (SELECT COUNT(*)::int FROM public.admin_members WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE'${branchFilter}) AS active_members,
        (SELECT COUNT(*)::int FROM public.admin_members WHERE library_id = $1::uuid AND deleted_at IS NULL AND (status::text = 'EXPIRING_SOON' OR (status::text = 'ACTIVE' AND expiry_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '7 days')))${branchFilter}) AS expiring_members,
        (SELECT COUNT(*)::int FROM public.admin_seats WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}) AS total_seats,
        (SELECT COUNT(*)::int FROM public.admin_seats WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('OCCUPIED', 'EXPIRING')${branchFilter}) AS occupied_seats,
        (SELECT COUNT(*)::int FROM public.admin_seats WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'FREE'${branchFilter}) AS free_seats,
        (SELECT COUNT(*)::int FROM public.admin_seats WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('MAINTENANCE', 'BROKEN')${branchFilter}) AS maintenance_seats,
        (SELECT COUNT(*)::int FROM public.admin_lockers WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}) AS total_lockers,
        (SELECT COUNT(*)::int FROM public.admin_lockers WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'OCCUPIED'${branchFilter}) AS occupied_lockers,
        (SELECT COALESCE(SUM(amount_minor + COALESCE(late_fee_minor, 0)), 0)::text FROM public.admin_payments WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PAID', 'COMPLETED', 'SUCCESS', 'VERIFIED', 'SETTLED')${payDateFilter}${branchFilter}) AS monthly_revenue_minor,
        (SELECT COALESCE(SUM(amount_minor), 0)::text FROM public.admin_expenses WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text <> 'REJECTED'${expDateFilter}${branchFilter}) AS monthly_expense_minor,
        (SELECT COALESCE(SUM(amount_minor + COALESCE(late_fee_minor, 0)), 0)::text FROM public.admin_payments WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PENDING', 'OVERDUE')${branchFilter}) AS pending_dues_minor,
        (SELECT COUNT(*)::int FROM public.admin_complaints WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text <> 'RESOLVED'${branchFilter}) AS open_complaints,
        (SELECT COUNT(*)::int FROM public.admin_enquiries WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('NEW', 'FOLLOW_UP', 'TRIAL_BOOKED')${branchFilter}) AS open_enquiries,
        (SELECT COUNT(*)::int FROM public.admin_notifications WHERE library_id = $1::uuid AND deleted_at IS NULL AND is_read = false${branchFilter}) AS unread_notifications,
        COALESCE(
          (SELECT currency FROM public.admin_payments WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter} ORDER BY payment_date DESC LIMIT 1),
          (SELECT currency FROM public.admin_expenses WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter} ORDER BY expense_date DESC LIMIT 1),
          'INR'
        ) AS currency`,
      params,
    )) as OverviewSqlRow[];

    const row = rows[0] ?? {
      total_members: 0,
      active_members: 0,
      expiring_members: 0,
      total_seats: 0,
      occupied_seats: 0,
      free_seats: 0,
      maintenance_seats: 0,
      total_lockers: 0,
      occupied_lockers: 0,
      monthly_revenue_minor: '0',
      monthly_expense_minor: '0',
      pending_dues_minor: '0',
      open_complaints: 0,
      open_enquiries: 0,
      unread_notifications: 0,
      currency: 'INR',
    };

    return {
      libraryId,
      branchId: branchId ?? null,
      totalMembers: row.total_members,
      activeMembers: row.active_members,
      expiringMembers: row.expiring_members,
      totalSeats: row.total_seats,
      occupiedSeats: row.occupied_seats,
      freeSeats: row.free_seats,
      maintenanceSeats: row.maintenance_seats,
      totalLockers: row.total_lockers,
      occupiedLockers: row.occupied_lockers,
      monthlyRevenueMinor: row.monthly_revenue_minor,
      monthlyExpenseMinor: row.monthly_expense_minor,
      pendingDuesMinor: row.pending_dues_minor,
      openComplaints: row.open_complaints,
      openEnquiries: row.open_enquiries,
      unreadNotifications: row.unread_notifications,
      currency: row.currency || 'INR',
    };
  }

  /**
   * [Scope: TENANT_DB] Computes per-branch member, seat occupancy, expenses, renewal rate, and revenue summary for dashboard leaderboard.
   */
  async getBranchSummary(
    manager: EntityManager,
    libraryId: string,
    opts: DashboardWindowOptions = { range: 'this_month' },
    branchId?: string,
  ): Promise<{
    currency: string;
    branchSummary: Array<{
      branchId: string;
      branchName: string;
      city: string | null;
      managerName: string | null;
      activeMembers: number;
      occupiedSeats: number;
      totalSeats: number;
      revenueMinor: string;
      expensesMinor: string;
      renewalRate: number;
      openComplaints: number;
    }>;
  }> {
    const params: unknown[] = [libraryId];
    let branchFilter = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = ` AND b.id = $${params.length}::uuid`;
    }
    const payDateFilter = buildDateWindowPredicate('p.payment_date', opts, params);
    const expDateFilter = buildDateWindowPredicate('e.expense_date', opts, params);

    const rows = (await manager.query(
      `SELECT b.id::text AS branch_id,
              b.name AS branch_name,
              b.city AS city,
              abs.manager_name AS manager_name,
              (SELECT COUNT(*)::int FROM public.admin_members m WHERE m.library_id = $1::uuid AND m.branch_id = b.id AND m.deleted_at IS NULL AND m.status::text = 'ACTIVE') AS active_members,
              (SELECT COALESCE(ROUND(COUNT(*) FILTER (WHERE m.status::text = 'ACTIVE') * 100.0 / NULLIF(COUNT(*), 0)), 0)::int FROM public.admin_members m WHERE m.library_id = $1::uuid AND m.branch_id = b.id AND m.deleted_at IS NULL) AS renewal_rate,
              (SELECT COUNT(*)::int FROM public.admin_seats s WHERE s.library_id = $1::uuid AND s.branch_id = b.id AND s.deleted_at IS NULL AND s.status::text IN ('OCCUPIED', 'EXPIRING')) AS occupied_seats,
              (SELECT COUNT(*)::int FROM public.admin_seats s WHERE s.library_id = $1::uuid AND s.branch_id = b.id AND s.deleted_at IS NULL) AS total_seats,
              (SELECT COALESCE(SUM(p.amount_minor + COALESCE(p.late_fee_minor, 0)), 0)::text FROM public.admin_payments p WHERE p.library_id = $1::uuid AND p.branch_id = b.id AND p.deleted_at IS NULL AND p.status::text IN ('PAID', 'COMPLETED', 'SUCCESS', 'VERIFIED', 'SETTLED')${payDateFilter}) AS revenue_minor,
              (SELECT COALESCE(SUM(e.amount_minor), 0)::text FROM public.admin_expenses e WHERE e.library_id = $1::uuid AND e.branch_id = b.id AND e.deleted_at IS NULL AND e.status::text <> 'REJECTED'${expDateFilter}) AS expenses_minor,
              (SELECT COUNT(*)::int FROM public.admin_complaints c WHERE c.library_id = $1::uuid AND c.branch_id = b.id AND c.deleted_at IS NULL AND c.status::text <> 'RESOLVED') AS open_complaints,
              COALESCE(
                (SELECT p.currency FROM public.admin_payments p WHERE p.library_id = $1::uuid AND p.deleted_at IS NULL ORDER BY p.payment_date DESC LIMIT 1),
                'INR'
              ) AS currency
         FROM public.branches b
         LEFT JOIN public.admin_branch_settings abs ON abs.branch_id = b.id AND abs.library_id = b.library_id AND abs.deleted_at IS NULL
        WHERE b.library_id = $1::uuid AND b.deleted_at IS NULL${branchFilter}
        ORDER BY b.name ASC
        LIMIT 500`,
      params,
    )) as Array<{
      branch_id: string;
      branch_name: string;
      city: string | null;
      manager_name: string | null;
      active_members: number;
      renewal_rate: number;
      occupied_seats: number;
      total_seats: number;
      revenue_minor: string;
      expenses_minor: string;
      open_complaints: number;
      currency: string;
    }>;

    return {
      currency: rows[0]?.currency || 'INR',
      branchSummary: rows.map((r) => ({
        branchId: r.branch_id,
        branchName: r.branch_name,
        city: r.city ?? null,
        managerName: r.manager_name ?? null,
        activeMembers: r.active_members,
        occupiedSeats: r.occupied_seats,
        totalSeats: r.total_seats,
        revenueMinor: r.revenue_minor,
        expensesMinor: r.expenses_minor,
        renewalRate: r.renewal_rate ?? 0,
        openComplaints: r.open_complaints ?? 0,
      })),
    };
  }
}
