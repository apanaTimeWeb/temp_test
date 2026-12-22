// RESPONSIBILITY: Read-only SQL repository for tenant business date, branch check, and dashboard overview aggregate counts.
// FLOW: service | repository -> ManagerDashboardOverviewCountsRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_DASHBOARD_OVERVIEW_LIMITS } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-constants/manager-dashboard-overview.constants.js';

import type { EntityManager } from 'typeorm';
import type {
  OverviewCountsRow,
  OverviewDateRange,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-types/manager-dashboard-overview.types.js';

@Injectable()
export class ManagerDashboardOverviewCountsRepository {
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [branchId, libraryId],
    )) as Array<{ ok: number }>;
    return rows.length > 0;
  }

  async resolveTenantBusinessDate(manager: EntityManager, libraryId: string): Promise<string> {
    const rows = (await manager.query(
      `SELECT to_char(NOW() AT TIME ZONE COALESCE(NULLIF(BTRIM(timezone), ''), 'Asia/Kolkata'), 'YYYY-MM-DD') AS "businessDate"
         FROM public.libraries
        WHERE id = $1::uuid AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId],
    )) as Array<{ businessDate?: string }>;
    const raw = rows[0]?.businessDate;
    if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  }

  async fetchCounts(
    manager: EntityManager,
    libraryId: string,
    branchId: string | undefined,
    range: OverviewDateRange,
  ): Promise<OverviewCountsRow> {
    const params: unknown[] = [libraryId];
    let branchFilter = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = ` AND branch_id = $${params.length}::uuid`;
    }
    const startIdx = params.length + 1;
    const endIdx = params.length + 2;
    const todayIdx = params.length + 3;
    const renewalDaysIdx = params.length + 4;
    const dropoutDaysIdx = params.length + 5;
    params.push(
      range.startDate,
      range.endDate,
      range.businessDate,
      MANAGER_DASHBOARD_OVERVIEW_LIMITS.RENEWAL_WINDOW_DAYS,
      MANAGER_DASHBOARD_OVERVIEW_LIMITS.DROPOUT_ABSENT_DAYS_THRESHOLD,
    );

    const rows = (await manager.query(
      `SELECT
        (SELECT COUNT(*)::int FROM public.admin_members
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE'${branchFilter}) AS total_members,
        (SELECT COUNT(*)::int FROM public.manager_member_attendances
          WHERE library_id = $1::uuid AND deleted_at IS NULL
            AND attendance_date BETWEEN $${startIdx}::date AND $${endIdx}::date
            AND status::text IN ('PRESENT', 'LATE')${branchFilter}) AS today_attendance,
        (SELECT COUNT(*)::int FROM public.admin_enquiries
          WHERE library_id = $1::uuid AND deleted_at IS NULL
            AND COALESCE(enquiry_date, created_at::date) BETWEEN $${startIdx}::date AND $${endIdx}::date${branchFilter}) AS new_enquiries_today,
        (SELECT COUNT(*)::int FROM public.admin_seats
          WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}) AS total_seats,
        (SELECT COUNT(*)::int FROM public.admin_seats
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('OCCUPIED', 'EXPIRING')${branchFilter}) AS occupied_seats,
        (SELECT COUNT(*)::int FROM public.admin_members
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE' AND fee_status::text = 'DUE'${branchFilter}) AS fees_due_count,
        (SELECT COUNT(*)::int FROM public.admin_members
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE'
            AND expiry_date IS NOT NULL
            AND expiry_date BETWEEN $${todayIdx}::date AND ($${todayIdx}::date + $${renewalDaysIdx}::int)${branchFilter}) AS renewals_due_count,
        (SELECT COUNT(*)::int FROM public.admin_enquiries
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('NEW', 'FOLLOW_UP', 'VISITED')${branchFilter}) AS open_enquiries_count,
        (SELECT COUNT(*)::int FROM public.admin_members
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE'
            AND COALESCE(consecutive_absent_days, 0) >= $${dropoutDaysIdx}::int${branchFilter}) AS dropout_risk_count,
        (SELECT COUNT(*)::int FROM public.admin_complaints
          WHERE library_id = $1::uuid AND deleted_at IS NULL
            AND (status::text IN ('OPEN', 'IN_PROGRESS') OR is_escalated_to_hq = true)
            AND status::text <> 'RESOLVED'${branchFilter}) AS facility_tickets_count,
        (SELECT COUNT(*)::int FROM public.manager_member_attendances
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND attendance_date = $${todayIdx}::date AND is_overstay = true${branchFilter}) AS overstay_count,
        COALESCE((SELECT SUM(CASE WHEN mode = 'CASH'::public.admin_payments_mode_enum THEN amount_minor + late_fee_minor ELSE 0 END)
          FROM public.admin_payments
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PAID', 'COMPLETED')
            AND payment_date BETWEEN $${startIdx}::date AND $${endIdx}::date${branchFilter}), 0)::bigint::text AS cash_minor_text,
        COALESCE((SELECT SUM(CASE WHEN mode <> 'CASH'::public.admin_payments_mode_enum THEN amount_minor + late_fee_minor ELSE 0 END)
          FROM public.admin_payments
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PAID', 'COMPLETED')
            AND payment_date BETWEEN $${startIdx}::date AND $${endIdx}::date${branchFilter}), 0)::bigint::text AS digital_minor_text,
        EXISTS (SELECT 1 FROM public.admin_daily_settlements
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status = 'APPROVED'::public.admin_daily_settlements_status_enum
            AND settlement_date BETWEEN $${startIdx}::date AND $${endIdx}::date${branchFilter}) AS settlement_verified`,
      params,
    )) as OverviewCountsRow[];

    return rows[0] ?? {
      total_members: 0, today_attendance: 0, new_enquiries_today: 0, total_seats: 0,
      occupied_seats: 0, fees_due_count: 0, renewals_due_count: 0, open_enquiries_count: 0,
      dropout_risk_count: 0, facility_tickets_count: 0, overstay_count: 0,
      cash_minor_text: '0', digital_minor_text: '0', settlement_verified: false,
    };
  }

  async fetchOccupancyCounts(
    manager: EntityManager,
    libraryId: string,
    branchId: string | undefined,
    businessDate: string,
  ): Promise<{ total_seats: number; occupied_seats: number; overstay_count: number }> {
    const params: unknown[] = [libraryId];
    let branchFilter = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = ` AND branch_id = $${params.length}::uuid`;
    }
    const todayIdx = params.length + 1;
    params.push(businessDate);
    const rows = (await manager.query(
      `SELECT
        (SELECT COUNT(*)::int FROM public.admin_seats
          WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}) AS total_seats,
        (SELECT COUNT(*)::int FROM public.admin_seats
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('OCCUPIED', 'EXPIRING')${branchFilter}) AS occupied_seats,
        (SELECT COUNT(*)::int FROM public.manager_member_attendances
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND attendance_date = $${todayIdx}::date AND is_overstay = true${branchFilter}) AS overstay_count`,
      params,
    )) as Array<{ total_seats: number; occupied_seats: number; overstay_count: number }>;
    return rows[0] ?? { total_seats: 0, occupied_seats: 0, overstay_count: 0 };
  }
}
