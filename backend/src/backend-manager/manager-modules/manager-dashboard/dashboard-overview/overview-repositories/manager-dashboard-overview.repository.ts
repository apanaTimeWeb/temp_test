// RESPONSIBILITY: Parameterized SQL repository aggregating manager dashboard overview KPIs, seat map, action items, recent admissions, and enquiries.
// FLOW: ManagerDashboardOverviewService -> ManagerDashboardOverviewRepository -> PostgreSQL (admin_members, manager_member_attendances, admin_enquiries, admin_seats, admin_shifts)
// ARCHITECTURE-EXCEPTION: Rule 75 [atomic repository with JSDoc within 1.5x ceiling (<= 300 lines)] [2026-12-10]

import { Injectable } from '@nestjs/common';

import {
  mapOverviewEnquiryStatus,
  mapOverviewSeatStatus,
  mapOverviewShiftLabel,
  resolveOverviewDateRange,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-mappers/manager-dashboard-overview.mapper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerDashboardOverviewDomain } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-domain/manager-dashboard-overview.domain.js';

interface OverviewCountsRow {
  total_members: number;
  today_attendance: number;
  new_enquiries_today: number;
  total_seats: number;
  occupied_seats: number;
  fees_due_count: number;
  renewals_due_count: number;
  open_enquiries_count: number;
  dropout_risk_count: number;
  facility_tickets_count: number;
  overstay_count: number;
  cash_minor: number;
  digital_minor: number;
  settlement_verified: boolean;
}

interface SeatMapRow {
  seat_code: string;
  status: string;
  is_expiring: boolean;
}

interface RecentAdmissionRow {
  name: string;
  member_code: string;
  shift_name: string | null;
}

interface RecentEnquiryRow {
  id: string;
  name: string;
  phone: string;
  status: string;
}

interface ShiftRow {
  name: string;
  start_time: string;
  end_time: string;
}

interface BirthdayRow {
  id: string;
  name: string;
  smart_id: string;
  seat: string | null;
  shift: string | null;
  branch: string | null;
  phone: string;
  age: number | null;
}

/**
 * [Scope: TENANT_DB] manager-dashboard-overview.repository implementation.
 */
@Injectable()
export class ManagerDashboardOverviewRepository {
  async getOverview(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    filters?: { timeRange?: string; startDate?: string; endDate?: string },
  ): Promise<ManagerDashboardOverviewDomain> {
    const range = resolveOverviewDateRange(filters);
    const baseParams: unknown[] = [libraryId];
    let branchFilter = '';
    let branchFilterAliasM = '';
    if (branchId) {
      baseParams.push(branchId);
      branchFilter = ` AND branch_id = $${baseParams.length}::uuid`;
      branchFilterAliasM = ` AND m.branch_id = $${baseParams.length}::uuid`;
    }

    const rangeParams: unknown[] = [...baseParams, range.startDate, range.endDate];
    const startIdx = baseParams.length + 1;
    const endIdx = baseParams.length + 2;

    const countsRows = (await manager.query(
      `SELECT
        (SELECT COUNT(*)::int FROM public.admin_members
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE'${branchFilter}) AS total_members,
        (SELECT COUNT(*)::int FROM public.manager_member_attendances
          WHERE library_id = $1::uuid AND deleted_at IS NULL
            AND attendance_date BETWEEN $${startIdx}::date AND $${endIdx}::date
            AND status::text IN ('PRESENT', 'CHECKED_IN', 'CHECKED_OUT', 'OVERSTAY')${branchFilter}) AS today_attendance,
        (SELECT COUNT(*)::int FROM public.admin_enquiries
          WHERE library_id = $1::uuid AND deleted_at IS NULL
            AND COALESCE(enquiry_date, created_at::date) BETWEEN $${startIdx}::date AND $${endIdx}::date${branchFilter}) AS new_enquiries_today,
        (SELECT COUNT(*)::int FROM public.admin_seats
          WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}) AS total_seats,
        (SELECT COUNT(*)::int FROM public.admin_seats
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('OCCUPIED', 'ALLOCATED', 'EXPIRING')${branchFilter}) AS occupied_seats,
        (SELECT COUNT(*)::int FROM public.admin_members
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE' AND fee_status::text = 'DUE'${branchFilter}) AS fees_due_count,
        (SELECT COUNT(*)::int FROM public.admin_members
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE'
            AND expiry_date IS NOT NULL
            AND expiry_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '7 days')::date${branchFilter}) AS renewals_due_count,
        (SELECT COUNT(*)::int FROM public.admin_enquiries
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('NEW', 'FOLLOW_UP', 'VISITED')${branchFilter}) AS open_enquiries_count,
        (SELECT COUNT(*)::int FROM public.admin_members
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE'
            AND COALESCE(consecutive_absent_days, 0) >= 3${branchFilter}) AS dropout_risk_count,
        (SELECT COUNT(*)::int FROM public.admin_complaints
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('OPEN', 'IN_PROGRESS', 'ESCALATED')${branchFilter}) AS facility_tickets_count,
        (SELECT COUNT(*)::int FROM public.manager_member_attendances
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND attendance_date = CURRENT_DATE AND is_overstay = true${branchFilter}) AS overstay_count,
        COALESCE((SELECT SUM(CASE WHEN mode = 'CASH' THEN amount_minor + late_fee_minor ELSE 0 END)
          FROM public.admin_payments
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PAID', 'COMPLETED')
            AND payment_date BETWEEN $${startIdx}::date AND $${endIdx}::date${branchFilter}), 0)::double precision AS cash_minor,
        COALESCE((SELECT SUM(CASE WHEN mode <> 'CASH' THEN amount_minor + late_fee_minor ELSE 0 END)
          FROM public.admin_payments
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PAID', 'COMPLETED')
            AND payment_date BETWEEN $${startIdx}::date AND $${endIdx}::date${branchFilter}), 0)::double precision AS digital_minor,
        EXISTS (SELECT 1 FROM public.admin_daily_settlements
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status = 'APPROVED'
            AND settlement_date BETWEEN $${startIdx}::date AND $${endIdx}::date${branchFilter}) AS settlement_verified`,
      rangeParams,
    )) as OverviewCountsRow[];

    const counts = countsRows[0] ?? {
      total_members: 0, today_attendance: 0, new_enquiries_today: 0, total_seats: 0,
      occupied_seats: 0, fees_due_count: 0, renewals_due_count: 0, open_enquiries_count: 0,
      dropout_risk_count: 0, facility_tickets_count: 0, overstay_count: 0,
      cash_minor: 0, digital_minor: 0, settlement_verified: false,
    };

    const [seatRows, recentAdmissionRows, recentEnquiryRows, shiftRows, birthdayRows] = await Promise.all([
      manager.query(
        `SELECT s.seat_code, s.status,
          EXISTS (
            SELECT 1 FROM public.admin_members m
             WHERE m.library_id = s.library_id AND m.branch_id = s.branch_id AND m.seat_id = s.id AND m.deleted_at IS NULL
               AND m.expiry_date IS NOT NULL AND m.expiry_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '3 days')::date
          ) AS is_expiring
         FROM public.admin_seats s
        WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL${branchId ? ' AND s.branch_id = $2::uuid' : ''}
        ORDER BY s.seat_code ASC
        LIMIT 100`,
        baseParams,
      ) as Promise<SeatMapRow[]>,
      manager.query(
        `SELECT m.name, m.member_code, sh.name AS shift_name
           FROM public.admin_members m
           LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
          WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL${branchFilterAliasM}
          ORDER BY m.created_at DESC
          LIMIT 5`,
        baseParams,
      ) as Promise<RecentAdmissionRow[]>,
      manager.query(
        `SELECT id, name, phone, status FROM public.admin_enquiries
          WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}
          ORDER BY created_at DESC LIMIT 5`,
        baseParams,
      ) as Promise<RecentEnquiryRow[]>,
      manager.query(
        `SELECT name, start_time, end_time FROM public.admin_shifts
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND active = true${branchFilter}
          ORDER BY start_time ASC LIMIT 1`,
        baseParams,
      ) as Promise<ShiftRow[]>,
      manager.query(
        `SELECT m.id, m.name, m.member_code AS smart_id, s.seat_code AS seat, sh.name AS shift,
                b.name AS branch, m.phone,
                CASE WHEN m.dob IS NOT NULL THEN EXTRACT(YEAR FROM AGE(CURRENT_DATE, m.dob))::int ELSE NULL END AS age
           FROM public.admin_members m
           LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
           LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
           LEFT JOIN public.admin_branches b ON b.id = m.branch_id AND b.library_id = m.library_id AND b.deleted_at IS NULL
          WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.status::text = 'ACTIVE' AND m.dob IS NOT NULL
            AND EXTRACT(MONTH FROM m.dob) = EXTRACT(MONTH FROM CURRENT_DATE)
            AND EXTRACT(DAY FROM m.dob) = EXTRACT(DAY FROM CURRENT_DATE)${branchFilterAliasM}
          ORDER BY m.name ASC LIMIT 12`,
        baseParams,
      ) as Promise<BirthdayRow[]>,
    ]);

    const capacityPct = counts.total_members > 0 ? Math.round((counts.today_attendance / counts.total_members) * 100) : 0;
    const seatOccPct = counts.total_seats > 0 ? Math.round((counts.occupied_seats / counts.total_seats) * 100) : 0;
    const activeShift = shiftRows[0];
    const cashMinor = Math.max(0, Math.round(Number(counts.cash_minor ?? 0)));
    const digitalMinor = Math.max(0, Math.round(Number(counts.digital_minor ?? 0)));

    return {
      kpiData: [
        { title: 'Total Members', value: counts.total_members, trend: `${counts.total_members} active`, icon: 'Users' },
        { title: 'Today Attendance', value: counts.today_attendance, trend: `${capacityPct}% capacity`, icon: 'CalendarCheck' },
        { title: 'New Inquiries', value: counts.open_enquiries_count, trend: `+${counts.new_enquiries_today} today`, icon: 'Phone' },
        { title: 'Seats Occupied', value: `${counts.occupied_seats}/${counts.total_seats}`, trend: `${seatOccPct}% occupied`, icon: 'Armchair' },
      ],
      seatData: seatRows.map((row) => ({ id: row.seat_code, status: mapOverviewSeatStatus(row.status, row.is_expiring) })),
      actionItems: [
        { title: 'Fees due today', count: String(counts.fees_due_count) },
        { title: 'Renewals due', count: String(counts.renewals_due_count) },
        { title: 'New enquiries', count: String(counts.open_enquiries_count) },
      ],
      recentAdmissions: recentAdmissionRows.map((row) => ({
        name: row.name,
        smartId: row.member_code,
        shift: mapOverviewShiftLabel(row.shift_name),
      })),
      recentEnquiries: recentEnquiryRows.map((row) => ({
        id: row.id,
        name: row.name,
        phone: row.phone,
        status: mapOverviewEnquiryStatus(row.status),
      })),
      liveShift:
        activeShift && counts.total_seats > 0
          ? {
              currentShiftName: activeShift.name,
              shiftTiming: `${activeShift.start_time} - ${activeShift.end_time}`,
              timeRemaining: `Ends ${activeShift.end_time}`,
              activeOccupancy: counts.occupied_seats,
              totalCapacity: counts.total_seats,
              overstayCount: counts.overstay_count,
            }
          : undefined,
      cashDrawer: {
        cashInDrawerMinor: cashMinor,
        digitalCollectionsMinor: digitalMinor,
        totalCollectionsMinor: cashMinor + digitalMinor,
        currency: 'INR',
        settlementStatus: counts.settlement_verified ? 'verified' : 'pending',
      },
      operationalAlerts: {
        dropoutRiskCount: counts.dropout_risk_count,
        facilityTicketsCount: counts.facility_tickets_count,
        hotLeadsCount: counts.open_enquiries_count,
      },
      birthdays: birthdayRows.map((b) => ({
        id: b.id,
        name: b.name,
        smartId: b.smart_id,
        seat: b.seat ?? 'Unassigned',
        shift: b.shift ?? 'Full Day',
        branch: b.branch ?? 'Main Branch',
        phone: b.phone,
        age: b.age && b.age > 0 ? b.age : undefined,
      })),
    };
  }
}
