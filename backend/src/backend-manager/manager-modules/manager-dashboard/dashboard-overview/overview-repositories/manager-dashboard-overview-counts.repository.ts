// RESPONSIBILITY: Read-only SQL repository for tenant business context, branch check, aggregate counts, and currency-grouped net drawer totals.
// FLOW: service | repository -> ManagerDashboardOverviewCountsRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_DASHBOARD_OVERVIEW_LIMITS } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-constants/manager-dashboard-overview.constants.js';

import type { EntityManager } from 'typeorm';
import type {
  OverviewBusinessContext,
  OverviewCountsRow,
  OverviewCurrencyDrawerRow,
  OverviewDateRange,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-types/manager-dashboard-overview.types.js';

const DEFAULT_TIMEZONE = 'Asia/Kolkata';

function formatFallbackClock(tz: string): OverviewBusinessContext {
  const now = new Date();
  const businessDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(now);
  const timeHHMM = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(now);
  return { businessDate, timezone: tz, timeHHMM };
}

@Injectable()
export class ManagerDashboardOverviewCountsRepository {
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [branchId, libraryId],
    )) as Array<{ ok: number }>;
    return rows.length > 0;
  }

  async resolveTenantBusinessContext(manager: EntityManager, libraryId: string): Promise<OverviewBusinessContext> {
    const rows = (await manager.query(
      `SELECT COALESCE(NULLIF(BTRIM(timezone), ''), '${DEFAULT_TIMEZONE}') AS timezone,
              to_char(NOW() AT TIME ZONE COALESCE(NULLIF(BTRIM(timezone), ''), '${DEFAULT_TIMEZONE}'), 'YYYY-MM-DD') AS "businessDate",
              to_char(NOW() AT TIME ZONE COALESCE(NULLIF(BTRIM(timezone), ''), '${DEFAULT_TIMEZONE}'), 'HH24:MI') AS "timeHHMM"
         FROM public.libraries
        WHERE id = $1::uuid AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId],
    )) as Array<{ timezone?: string; businessDate?: string; timeHHMM?: string }>;
    const row = rows[0];
    const timezone = typeof row?.timezone === 'string' && row.timezone.trim() ? row.timezone.trim() : DEFAULT_TIMEZONE;
    const fallback = formatFallbackClock(DEFAULT_TIMEZONE);
    const businessDate = typeof row?.businessDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(row.businessDate)
      ? row.businessDate : fallback.businessDate;
    const timeHHMM = typeof row?.timeHHMM === 'string' && /^\d{2}:\d{2}$/.test(row.timeHHMM)
      ? row.timeHHMM : fallback.timeHHMM;
    return { businessDate, timezone, timeHHMM };
  }

  async resolveTenantBusinessDate(manager: EntityManager, libraryId: string): Promise<string> {
    return (await this.resolveTenantBusinessContext(manager, libraryId)).businessDate;
  }

  async fetchCurrencyDrawerBreakdown(
    manager: EntityManager,
    libraryId: string,
    branchId: string | undefined,
    range: OverviewDateRange,
  ): Promise<OverviewCurrencyDrawerRow[]> {
    const params: unknown[] = [libraryId];
    let branchFilter = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = ` AND branch_id = $${params.length}::uuid`;
    }
    const startIdx = params.length + 1;
    const endIdx = params.length + 2;
    const tzIdx = params.length + 3;
    params.push(range.startDate, range.endDate, range.timezone ?? DEFAULT_TIMEZONE);

    return (await manager.query(
      `WITH pay AS (
         SELECT UPPER(COALESCE(NULLIF(BTRIM(currency), ''), 'INR')) AS currency,
                SUM(CASE WHEN mode = 'CASH'::public.admin_payments_mode_enum THEN amount_minor + late_fee_minor ELSE 0 END) AS cash_minor,
                SUM(CASE WHEN mode <> 'CASH'::public.admin_payments_mode_enum THEN amount_minor + late_fee_minor ELSE 0 END) AS digital_minor
           FROM public.admin_payments
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PAID', 'COMPLETED')
            AND payment_date BETWEEN $${startIdx}::date AND $${endIdx}::date${branchFilter}
          GROUP BY UPPER(COALESCE(NULLIF(BTRIM(currency), ''), 'INR'))
       ), ref AS (
         SELECT UPPER(COALESCE(NULLIF(BTRIM(currency), ''), 'INR')) AS currency,
                SUM(CASE WHEN UPPER(COALESCE(payment_method, '')) = 'CASH' THEN refund_amount_minor ELSE 0 END) AS cash_minor,
                SUM(CASE WHEN UPPER(COALESCE(payment_method, '')) <> 'CASH' THEN refund_amount_minor ELSE 0 END) AS digital_minor
           FROM public.admin_refunds
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PROCESSED', 'DISBURSED')
            AND COALESCE(processed_date, (updated_at AT TIME ZONE $${tzIdx}::text)::date) BETWEEN $${startIdx}::date AND $${endIdx}::date${branchFilter}
          GROUP BY UPPER(COALESCE(NULLIF(BTRIM(currency), ''), 'INR'))
       ), exp AS (
         SELECT UPPER(COALESCE(NULLIF(BTRIM(currency), ''), 'INR')) AS currency,
                SUM(CASE WHEN mode::text = 'CASH' THEN amount_minor ELSE 0 END) AS cash_minor
           FROM public.admin_expenses
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'APPROVED'
            AND expense_date BETWEEN $${startIdx}::date AND $${endIdx}::date${branchFilter}
          GROUP BY UPPER(COALESCE(NULLIF(BTRIM(currency), ''), 'INR'))
       )
       SELECT COALESCE(p.currency, r.currency, e.currency) AS currency,
              (COALESCE(p.cash_minor, 0) - COALESCE(r.cash_minor, 0) - COALESCE(e.cash_minor, 0))::bigint::text AS cash_minor_text,
              (COALESCE(p.digital_minor, 0) - COALESCE(r.digital_minor, 0))::bigint::text AS digital_minor_text
         FROM pay p
         FULL OUTER JOIN ref r ON r.currency = p.currency
         FULL OUTER JOIN exp e ON e.currency = COALESCE(p.currency, r.currency)
        ORDER BY COALESCE(p.currency, r.currency, e.currency) ASC`,
      params,
    )) as OverviewCurrencyDrawerRow[];
  }

  async fetchCounts(manager: EntityManager, libraryId: string, branchId: string | undefined, range: OverviewDateRange): Promise<OverviewCountsRow> {
    const params: unknown[] = [libraryId];
    const branchFilter = branchId ? (params.push(branchId), ` AND branch_id = $${params.length}::uuid`) : '';
    const [startIdx, endIdx, todayIdx, renewalDaysIdx, dropoutDaysIdx, tzIdx] = [1, 2, 3, 4, 5, 6].map((n) => params.length + n);
    params.push(range.startDate, range.endDate, range.businessDate, MANAGER_DASHBOARD_OVERVIEW_LIMITS.RENEWAL_WINDOW_DAYS, MANAGER_DASHBOARD_OVERVIEW_LIMITS.DROPOUT_ABSENT_DAYS_THRESHOLD, range.timezone ?? DEFAULT_TIMEZONE);
    const settlementVerifiedExpr = branchId
      ? `((SELECT COUNT(DISTINCT ds.settlement_date)::int FROM public.admin_daily_settlements ds WHERE ds.library_id = $1::uuid AND ds.branch_id = $2::uuid AND ds.deleted_at IS NULL AND ds.status = 'APPROVED'::public.admin_daily_settlements_status_enum AND ds.settlement_date BETWEEN $${startIdx}::date AND $${endIdx}::date) >= (($${endIdx}::date - $${startIdx}::date) + 1) AND NOT EXISTS (SELECT 1 FROM public.admin_daily_settlements ds2 WHERE ds2.library_id = $1::uuid AND ds2.branch_id = $2::uuid AND ds2.deleted_at IS NULL AND ds2.status <> 'APPROVED'::public.admin_daily_settlements_status_enum AND ds2.settlement_date BETWEEN $${startIdx}::date AND $${endIdx}::date))`
      : `((SELECT COUNT(*)::int FROM public.branches b WHERE b.library_id = $1::uuid AND b.deleted_at IS NULL AND LOWER(b.status) = 'active') > 0 AND (SELECT COUNT(DISTINCT (ds.branch_id, ds.settlement_date))::int FROM public.admin_daily_settlements ds INNER JOIN public.branches br ON br.id = ds.branch_id AND br.library_id = ds.library_id AND br.deleted_at IS NULL AND LOWER(br.status) = 'active' WHERE ds.library_id = $1::uuid AND ds.deleted_at IS NULL AND ds.status = 'APPROVED'::public.admin_daily_settlements_status_enum AND ds.settlement_date BETWEEN $${startIdx}::date AND $${endIdx}::date) >= ((SELECT COUNT(*)::int FROM public.branches b WHERE b.library_id = $1::uuid AND b.deleted_at IS NULL AND LOWER(b.status) = 'active') * (($${endIdx}::date - $${startIdx}::date) + 1)) AND NOT EXISTS (SELECT 1 FROM public.admin_daily_settlements ds2 WHERE ds2.library_id = $1::uuid AND ds2.deleted_at IS NULL AND ds2.status <> 'APPROVED'::public.admin_daily_settlements_status_enum AND ds2.settlement_date BETWEEN $${startIdx}::date AND $${endIdx}::date))`;
    const [rows, currencyRows] = await Promise.all([
      manager.query(
        `SELECT
          (SELECT COUNT(*)::int FROM public.admin_members WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE'${branchFilter}) AS total_members,
          (SELECT COUNT(*)::int FROM public.admin_members WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}) AS all_members_count,
          (SELECT COUNT(*)::int FROM public.manager_member_attendances WHERE library_id = $1::uuid AND deleted_at IS NULL AND attendance_date BETWEEN $${startIdx}::date AND $${endIdx}::date AND status::text IN ('PRESENT', 'LATE')${branchFilter}) AS today_attendance,
          (SELECT COUNT(*)::int FROM public.admin_enquiries WHERE library_id = $1::uuid AND deleted_at IS NULL AND COALESCE(enquiry_date, (created_at AT TIME ZONE $${tzIdx}::text)::date) BETWEEN $${startIdx}::date AND $${endIdx}::date${branchFilter}) AS new_enquiries_today,
          (SELECT COUNT(*)::int FROM public.admin_enquiries WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'NEW'${branchFilter}) AS new_enquiries_unactioned_count,
          (SELECT COUNT(*)::int FROM public.admin_seats WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text NOT IN ('MAINTENANCE', 'BROKEN')${branchFilter}) AS total_seats,
          (SELECT COUNT(*)::int FROM public.admin_seats WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('OCCUPIED', 'EXPIRING')${branchFilter}) AS occupied_seats,
          (SELECT COUNT(*)::int FROM public.admin_members WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE' AND (fee_status::text = 'DUE' OR COALESCE(due_fee_minor, 0) > 0)${branchFilter}) AS fees_due_count,
          (SELECT COUNT(*)::int FROM public.manager_payment_promises WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PENDING', 'OVERDUE')${branchFilter}) AS payment_promises_count,
          (SELECT COUNT(*)::int FROM public.admin_members WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE' AND expiry_date IS NOT NULL AND expiry_date BETWEEN $${todayIdx}::date AND ($${todayIdx}::date + $${renewalDaysIdx}::int)${branchFilter}) AS renewals_due_count,
          (SELECT COUNT(*)::int FROM public.admin_enquiries WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('NEW', 'FOLLOW_UP', 'VISITED')${branchFilter}) AS open_enquiries_count,
          (SELECT COUNT(*)::int FROM public.admin_members WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE' AND COALESCE(consecutive_absent_days, 0) >= $${dropoutDaysIdx}::int${branchFilter}) AS dropout_risk_count,
          (SELECT COUNT(*)::int FROM public.admin_complaints WHERE library_id = $1::uuid AND deleted_at IS NULL AND (status::text IN ('OPEN', 'IN_PROGRESS') OR is_escalated_to_hq = true) AND status::text <> 'RESOLVED'${branchFilter}) AS facility_tickets_count,
          (SELECT COUNT(*)::int FROM public.manager_member_attendances WHERE library_id = $1::uuid AND deleted_at IS NULL AND attendance_date = $${todayIdx}::date AND is_overstay = true AND out_time IS NULL${branchFilter}) AS overstay_count,
          '0'::bigint::text AS cash_minor_text, '0'::bigint::text AS digital_minor_text,
          ${settlementVerifiedExpr} AS settlement_verified`,
        params,
      ) as Promise<OverviewCountsRow[]>,
      this.fetchCurrencyDrawerBreakdown(manager, libraryId, branchId, range),
    ]);

    const base = rows[0] ?? {
      total_members: 0, today_attendance: 0, new_enquiries_today: 0, new_enquiries_unactioned_count: 0, total_seats: 0,
      occupied_seats: 0, fees_due_count: 0, renewals_due_count: 0, open_enquiries_count: 0,
      dropout_risk_count: 0, facility_tickets_count: 0, overstay_count: 0,
      cash_minor_text: '0', digital_minor_text: '0', settlement_verified: false,
    };
    const primary = currencyRows[0];
    return {
      ...base,
      currency: primary?.currency ?? 'INR',
      cash_minor_text: primary?.cash_minor_text ?? base.cash_minor_text ?? '0',
      digital_minor_text: primary?.digital_minor_text ?? base.digital_minor_text ?? '0',
      currency_totals: currencyRows.length > 0 ? currencyRows : undefined,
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
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text NOT IN ('MAINTENANCE', 'BROKEN')${branchFilter}) AS total_seats,
        (SELECT COUNT(*)::int FROM public.admin_seats
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('OCCUPIED', 'EXPIRING')${branchFilter}) AS occupied_seats,
        (SELECT COUNT(*)::int FROM public.manager_member_attendances
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND attendance_date = $${todayIdx}::date
            AND is_overstay = true AND out_time IS NULL${branchFilter}) AS overstay_count`,
      params,
    )) as Array<{ total_seats: number; occupied_seats: number; overstay_count: number }>;
    return rows[0] ?? { total_seats: 0, occupied_seats: 0, overstay_count: 0 };
  }
}
