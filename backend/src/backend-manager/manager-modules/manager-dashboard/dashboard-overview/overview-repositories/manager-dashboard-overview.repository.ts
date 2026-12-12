// RESPONSIBILITY: Parameterized SQL repository aggregating manager dashboard overview KPIs, seat map, action items, recent admissions, and enquiries.
// FLOW: ManagerDashboardOverviewService -> ManagerDashboardOverviewRepository -> PostgreSQL (admin_members, manager_member_attendances, admin_enquiries, admin_seats, admin_shifts)
// ARCHITECTURE-EXCEPTION: Rule 75 [atomic repository with JSDoc within 1.5x ceiling (<= 300 lines)] [2026-12-10]

import { Injectable } from '@nestjs/common';

import type { EntityManager } from 'typeorm';
import type {
  ManagerDashboardOverviewDomain,
  ManagerDashboardOverviewEnquiryStatus,
  ManagerDashboardOverviewSeatStatus,
  ManagerDashboardOverviewShiftLabel,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-domain/manager-dashboard-overview.domain.js';

interface OverviewCountsRow {
  total_members: number;
  today_attendance: number;
  new_enquiries_today: number;
  total_seats: number;
  occupied_seats: number;
  fees_due_count: number;
  renewals_due_count: number;
  open_enquiries_count: number;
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

/**
 * [Scope: TENANT_DB] manager-dashboard-overview.repository implementation.
 */
@Injectable()
export class ManagerDashboardOverviewRepository {
  private mapSeatStatus(rawStatus: string, isExpiring: boolean): ManagerDashboardOverviewSeatStatus {
    if (isExpiring) return 'expiring';
    const norm = rawStatus.toUpperCase();
    if (norm === 'OCCUPIED' || norm === 'ALLOCATED' || norm === 'RESERVED') return 'occupied';
    return 'available';
  }

  private mapShiftLabel(rawShift: string | null): ManagerDashboardOverviewShiftLabel {
    const norm = (rawShift ?? '').toLowerCase();
    if (norm.includes('morning')) return 'Morning';
    if (norm.includes('afternoon')) return 'Afternoon';
    if (norm.includes('evening')) return 'Evening';
    if (norm.includes('night')) return 'Night';
    return 'Full Day';
  }

  private mapEnquiryStatus(rawStatus: string): ManagerDashboardOverviewEnquiryStatus {
    switch (rawStatus.toUpperCase()) {
      case 'VISITED':
        return 'Visited';
      case 'FOLLOW_UP':
      case 'INTERESTED':
        return 'Interested';
      case 'CONVERTED':
        return 'Converted';
      case 'LOST':
        return 'Lost';
      default:
        return 'New';
    }
  }

  async getOverview(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<ManagerDashboardOverviewDomain> {
    const params: unknown[] = [libraryId];
    let branchFilter = '';
    let branchFilterAliasM = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = ` AND branch_id = $${params.length}::uuid`;
      branchFilterAliasM = ` AND m.branch_id = $${params.length}::uuid`;
    }

    const countsRows = (await manager.query(
      `SELECT
        (SELECT COUNT(*)::int FROM public.admin_members
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE'${branchFilter}) AS total_members,
        (SELECT COUNT(*)::int FROM public.manager_member_attendances
          WHERE library_id = $1::uuid AND deleted_at IS NULL
            AND attendance_date = CURRENT_DATE
            AND status::text IN ('PRESENT', 'CHECKED_IN', 'CHECKED_OUT', 'OVERSTAY')${branchFilter}) AS today_attendance,
        (SELECT COUNT(*)::int FROM public.admin_enquiries
          WHERE library_id = $1::uuid AND deleted_at IS NULL
            AND COALESCE(enquiry_date, created_at::date) = CURRENT_DATE${branchFilter}) AS new_enquiries_today,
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
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('NEW', 'FOLLOW_UP', 'VISITED')${branchFilter}) AS open_enquiries_count`,
      params,
    )) as OverviewCountsRow[];

    const counts = countsRows[0] ?? {
      total_members: 0,
      today_attendance: 0,
      new_enquiries_today: 0,
      total_seats: 0,
      occupied_seats: 0,
      fees_due_count: 0,
      renewals_due_count: 0,
      open_enquiries_count: 0,
    };

    const seatRows = (await manager.query(
      `SELECT
        s.seat_code,
        s.status,
        EXISTS (
          SELECT 1 FROM public.admin_members m
           WHERE m.library_id = s.library_id AND m.branch_id = s.branch_id AND m.seat_id = s.id AND m.deleted_at IS NULL
             AND m.expiry_date IS NOT NULL
             AND m.expiry_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '3 days')::date
        ) AS is_expiring
       FROM public.admin_seats s
      WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL${branchId ? ' AND s.branch_id = $2::uuid' : ''}
      ORDER BY s.seat_code ASC
      LIMIT 24`,
      params,
    )) as SeatMapRow[];

    const recentAdmissionRows = (await manager.query(
      `SELECT m.name, m.member_code, sh.name AS shift_name
         FROM public.admin_members m
         LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
        WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL${branchFilterAliasM}
        ORDER BY m.created_at DESC
        LIMIT 5`,
      params,
    )) as RecentAdmissionRow[];

    const recentEnquiryRows = (await manager.query(
      `SELECT id, name, phone, status
         FROM public.admin_enquiries
        WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}
        ORDER BY created_at DESC
        LIMIT 5`,
      params,
    )) as RecentEnquiryRow[];

    const capacityPct = counts.total_members > 0 ? Math.round((counts.today_attendance / counts.total_members) * 100) : 0;
    const seatOccPct = counts.total_seats > 0 ? Math.round((counts.occupied_seats / counts.total_seats) * 100) : 0;

    return {
      kpiData: [
        { title: 'Total Members', value: counts.total_members, trend: `${counts.total_members} active`, icon: 'Users' },
        { title: 'Today Attendance', value: counts.today_attendance, trend: `${capacityPct}% capacity`, icon: 'CalendarCheck' },
        { title: 'New Inquiries', value: counts.open_enquiries_count, trend: `+${counts.new_enquiries_today} today`, icon: 'Phone' },
        { title: 'Seats Occupied', value: `${counts.occupied_seats}/${counts.total_seats}`, trend: `${seatOccPct}% occupied`, icon: 'Armchair' },
      ],
      seatData: seatRows.map((row) => ({
        id: row.seat_code,
        status: this.mapSeatStatus(row.status, row.is_expiring),
      })),
      actionItems: [
        { title: 'Fees due today', count: String(counts.fees_due_count) },
        { title: 'Renewals due', count: String(counts.renewals_due_count) },
        { title: 'New enquiries', count: String(counts.open_enquiries_count) },
      ],
      recentAdmissions: recentAdmissionRows.map((row) => ({
        name: row.name,
        smartId: row.member_code,
        shift: this.mapShiftLabel(row.shift_name),
      })),
      recentEnquiries: recentEnquiryRows.map((row) => ({
        id: row.id,
        name: row.name,
        phone: row.phone,
        status: this.mapEnquiryStatus(row.status),
      })),
    };
  }
}
