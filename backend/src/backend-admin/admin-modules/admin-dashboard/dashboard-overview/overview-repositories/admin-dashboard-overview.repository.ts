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
  async getOverview(manager: EntityManager, libraryId: string, branchId?: string): Promise<AdminDashboardOverviewDomain> {
    const params: unknown[] = [libraryId];
    let branchFilter = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = ` AND branch_id = $${params.length}::uuid`;
    }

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
        (SELECT COALESCE(SUM(amount_minor + COALESCE(late_fee_minor, 0)), 0)::text FROM public.admin_payments WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PAID', 'COMPLETED', 'SUCCESS', 'VERIFIED', 'SETTLED') AND date_trunc('month', payment_date) = date_trunc('month', CURRENT_DATE)${branchFilter}) AS monthly_revenue_minor,
        (SELECT COALESCE(SUM(amount_minor), 0)::text FROM public.admin_expenses WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text <> 'REJECTED' AND date_trunc('month', expense_date) = date_trunc('month', CURRENT_DATE)${branchFilter}) AS monthly_expense_minor,
        (SELECT COALESCE(SUM(amount_minor + COALESCE(late_fee_minor, 0)), 0)::text FROM public.admin_payments WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PENDING', 'OVERDUE')${branchFilter}) AS pending_dues_minor,
        (SELECT COUNT(*)::int FROM public.admin_complaints WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text <> 'RESOLVED'${branchFilter}) AS open_complaints,
        (SELECT COUNT(*)::int FROM public.admin_enquiries WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('NEW', 'FOLLOW_UP', 'TRIAL_BOOKED')${branchFilter}) AS open_enquiries,
        (SELECT COUNT(*)::int FROM public.admin_notifications WHERE library_id = $1::uuid AND deleted_at IS NULL AND is_read = false${branchFilter}) AS unread_notifications`,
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
      currency: 'INR',
    };
  }

  /**
   * [Scope: TENANT_DB] Computes per-branch member, seat occupancy, and revenue summary for dashboard leaderboard.
   */
  async getBranchSummary(
    manager: EntityManager,
    libraryId: string,
    range: 'thisMonth' | 'last3Months' | 'thisYear' = 'thisMonth',
    branchId?: string,
  ): Promise<
    Array<{
      branchId: string;
      branchName: string;
      activeMembers: number;
      occupiedSeats: number;
      totalSeats: number;
      revenueMinor: string;
    }>
  > {
    const startExpr =
      range === 'last3Months'
        ? `(date_trunc('month', CURRENT_DATE) - INTERVAL '2 months')::date`
        : range === 'thisYear'
          ? `date_trunc('year', CURRENT_DATE)::date`
          : `date_trunc('month', CURRENT_DATE)::date`;
    const params: unknown[] = [libraryId];
    let branchFilter = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = ` AND b.id = $${params.length}::uuid`;
    }

    const rows = (await manager.query(
      `SELECT b.id::text AS branch_id,
              b.name AS branch_name,
              (SELECT COUNT(*)::int FROM public.admin_members m WHERE m.library_id = $1::uuid AND m.branch_id = b.id AND m.deleted_at IS NULL AND m.status::text = 'ACTIVE') AS active_members,
              (SELECT COUNT(*)::int FROM public.admin_seats s WHERE s.library_id = $1::uuid AND s.branch_id = b.id AND s.deleted_at IS NULL AND s.status::text IN ('OCCUPIED', 'EXPIRING')) AS occupied_seats,
              (SELECT COUNT(*)::int FROM public.admin_seats s WHERE s.library_id = $1::uuid AND s.branch_id = b.id AND s.deleted_at IS NULL) AS total_seats,
              (SELECT COALESCE(SUM(p.amount_minor + COALESCE(p.late_fee_minor, 0)), 0)::text FROM public.admin_payments p WHERE p.library_id = $1::uuid AND p.branch_id = b.id AND p.deleted_at IS NULL AND p.status::text IN ('PAID', 'COMPLETED', 'SUCCESS', 'VERIFIED', 'SETTLED') AND p.payment_date >= ${startExpr}) AS revenue_minor
         FROM public.branches b
        WHERE b.library_id = $1::uuid AND b.deleted_at IS NULL${branchFilter}
        ORDER BY b.name ASC
        LIMIT 500`,
      params,
    )) as Array<{
      branch_id: string;
      branch_name: string;
      active_members: number;
      occupied_seats: number;
      total_seats: number;
      revenue_minor: string;
    }>;

    return rows.map((r) => ({
      branchId: r.branch_id,
      branchName: r.branch_name,
      activeMembers: r.active_members,
      occupiedSeats: r.occupied_seats,
      totalSeats: r.total_seats,
      revenueMinor: r.revenue_minor,
    }));
  }
}
