// RESPONSIBILITY: Read-only SQL repository loading dashboard widgets and assembling domain overview.
// FLOW: service -> ManagerDashboardOverviewRepository -> PostgreSQL (seats, members, enquiries, shifts, branches)

import { Injectable } from '@nestjs/common';

import { MANAGER_DASHBOARD_OVERVIEW_LIMITS } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-constants/manager-dashboard-overview.constants.js';
import {
  mapOverviewEnquiryStatus,
  mapOverviewSeatStatus,
  mapOverviewShiftLabel,
  parseSafeMinorInt,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-mappers/manager-dashboard-overview.mapper.js';
import { ManagerDashboardOverviewCountsRepository } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-repositories/manager-dashboard-overview-counts.repository.js';

import type { EntityManager } from 'typeorm';
import type { ManagerDashboardOverviewDomain } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-domain/manager-dashboard-overview.domain.js';
import type {
  OverviewBirthdayRow,
  OverviewDateRange,
  OverviewRecentAdmissionRow,
  OverviewRecentEnquiryRow,
  OverviewSeatMapRow,
  OverviewShiftRow,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-types/manager-dashboard-overview.types.js';

/**
 * [Scope: TENANT_DB] manager-dashboard-overview widget & assembly repository.
 */
@Injectable()
export class ManagerDashboardOverviewRepository {
  constructor(private readonly countsRepo: ManagerDashboardOverviewCountsRepository) {}

  async getOverview(
    manager: EntityManager,
    libraryId: string,
    branchId: string | undefined,
    range: OverviewDateRange,
  ): Promise<ManagerDashboardOverviewDomain> {
    const counts = await this.countsRepo.fetchCounts(manager, libraryId, branchId, range);

    const baseParams: unknown[] = [libraryId];
    const branchClause = branchId ? ` AND branch_id = $2::uuid` : '';
    const branchClauseM = branchId ? ` AND m.branch_id = $2::uuid` : '';
    const branchClauseS = branchId ? ` AND s.branch_id = $2::uuid` : '';
    if (branchId) baseParams.push(branchId);

    const seatDateIdx = baseParams.length + 1;
    const seatDaysIdx = baseParams.length + 2;
    const seatLimitIdx = baseParams.length + 3;
    const seatParams = [...baseParams, range.businessDate, MANAGER_DASHBOARD_OVERVIEW_LIMITS.EXPIRING_SEAT_WINDOW_DAYS, MANAGER_DASHBOARD_OVERVIEW_LIMITS.SEAT_MAP_LIMIT];

    const listParams = [...baseParams, MANAGER_DASHBOARD_OVERVIEW_LIMITS.RECENT_LIST_LIMIT];
    const listLimitIdx = listParams.length;

    const bdayParams = [...baseParams, range.businessDate, MANAGER_DASHBOARD_OVERVIEW_LIMITS.BIRTHDAYS_LIMIT];
    const bdayDateIdx = baseParams.length + 1;
    const bdayLimitIdx = baseParams.length + 2;

    const [seatRows, admissionRows, enquiryRows, shiftRows, birthdayRows] = await Promise.all([
      manager.query(
        `SELECT s.seat_code, s.status::text AS status,
                EXISTS (
                  SELECT 1 FROM public.admin_members m
                   WHERE m.library_id = s.library_id AND m.branch_id = s.branch_id AND m.seat_id = s.id AND m.deleted_at IS NULL
                     AND m.expiry_date IS NOT NULL
                     AND m.expiry_date BETWEEN $${seatDateIdx}::date AND ($${seatDateIdx}::date + $${seatDaysIdx}::int)
                ) AS is_expiring
           FROM public.admin_seats s
          WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL${branchClauseS}
          ORDER BY s.seat_code ASC, s.id ASC
          LIMIT $${seatLimitIdx}::int`,
        seatParams,
      ) as Promise<OverviewSeatMapRow[]>,
      manager.query(
        `SELECT m.name, m.member_code, sh.name AS shift_name
           FROM public.admin_members m
           LEFT JOIN public.admin_shifts sh
             ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
          WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL${branchClauseM}
          ORDER BY m.created_at DESC, m.id DESC
          LIMIT $${listLimitIdx}::int`,
        listParams,
      ) as Promise<OverviewRecentAdmissionRow[]>,
      manager.query(
        `SELECT id, name, phone, status::text AS status
           FROM public.admin_enquiries
          WHERE library_id = $1::uuid AND deleted_at IS NULL${branchClause}
          ORDER BY created_at DESC, id DESC
          LIMIT $${listLimitIdx}::int`,
        listParams,
      ) as Promise<OverviewRecentEnquiryRow[]>,
      manager.query(
        `SELECT name, start_time, end_time
           FROM public.admin_shifts
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND active = true${branchClause}
          ORDER BY start_time ASC, id ASC
          LIMIT 1`,
        baseParams,
      ) as Promise<OverviewShiftRow[]>,
      manager.query(
        `SELECT m.id, m.name, m.member_code AS smart_id, s.seat_code AS seat, sh.name AS shift,
                b.name AS branch, m.phone,
                CASE WHEN m.dob IS NOT NULL THEN EXTRACT(YEAR FROM AGE($${bdayDateIdx}::date, m.dob))::int ELSE NULL END AS age
           FROM public.admin_members m
           LEFT JOIN public.admin_seats s
             ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
           LEFT JOIN public.admin_shifts sh
             ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
           LEFT JOIN public.branches b
             ON b.id = m.branch_id AND b.library_id = m.library_id AND b.deleted_at IS NULL
          WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.status::text = 'ACTIVE' AND m.dob IS NOT NULL
            AND EXTRACT(MONTH FROM m.dob) = EXTRACT(MONTH FROM $${bdayDateIdx}::date)
            AND EXTRACT(DAY FROM m.dob) = EXTRACT(DAY FROM $${bdayDateIdx}::date)${branchClauseM}
          ORDER BY m.name ASC, m.id ASC
          LIMIT $${bdayLimitIdx}::int`,
        bdayParams,
      ) as Promise<OverviewBirthdayRow[]>,
    ]);

    const totalMembers = Number(counts.total_members ?? 0);
    const todayAttendance = Number(counts.today_attendance ?? 0);
    const newEnquiriesToday = Number(counts.new_enquiries_today ?? 0);
    const totalSeats = Number(counts.total_seats ?? 0);
    const occupiedSeats = Number(counts.occupied_seats ?? 0);
    const feesDueCount = Number(counts.fees_due_count ?? 0);
    const renewalsDueCount = Number(counts.renewals_due_count ?? 0);
    const openEnquiriesCount = Number(counts.open_enquiries_count ?? 0);
    const dropoutRiskCount = Number(counts.dropout_risk_count ?? 0);
    const facilityTicketsCount = Number(counts.facility_tickets_count ?? 0);
    const overstayCount = Number(counts.overstay_count ?? 0);

    const capacityPct = totalMembers > 0 ? Math.round((todayAttendance / totalMembers) * 100) : 0;
    const seatOccPct = totalSeats > 0 ? Math.round((occupiedSeats / totalSeats) * 100) : 0;
    const cashMinor = parseSafeMinorInt(counts.cash_minor_text, 'cashInDrawerMinor');
    const digitalMinor = parseSafeMinorInt(counts.digital_minor_text, 'digitalCollectionsMinor');
    const activeShift = shiftRows[0];

    return {
      kpiData: [
        { title: 'Total Members', value: totalMembers, trend: `${totalMembers} active`, icon: 'Users' },
        { title: 'Today Attendance', value: todayAttendance, trend: `${capacityPct}% capacity`, icon: 'CalendarCheck' },
        { title: 'New Inquiries', value: openEnquiriesCount, trend: `+${newEnquiriesToday} today`, icon: 'Phone' },
        { title: 'Seats Occupied', value: `${occupiedSeats}/${totalSeats}`, trend: `${seatOccPct}% occupied`, icon: 'Armchair' },
      ],
      seatData: seatRows.map((row) => ({ id: row.seat_code, status: mapOverviewSeatStatus(row.status, Boolean(row.is_expiring)) })),
      actionItems: [
        { title: 'Fees due today', count: String(feesDueCount) },
        { title: 'Renewals due', count: String(renewalsDueCount) },
        { title: 'New enquiries', count: String(openEnquiriesCount) },
      ],
      recentAdmissions: admissionRows.map((row) => ({
        name: row.name,
        smartId: row.member_code ?? 'PENDING',
        shift: mapOverviewShiftLabel(row.shift_name),
      })),
      recentEnquiries: enquiryRows.map((row) => ({
        id: row.id,
        name: row.name,
        phone: row.phone ?? '',
        status: mapOverviewEnquiryStatus(row.status),
      })),
      liveShift: activeShift && totalSeats > 0
        ? {
            currentShiftName: activeShift.name,
            shiftTiming: `${activeShift.start_time} - ${activeShift.end_time}`,
            timeRemaining: `Ends ${activeShift.end_time}`,
            activeOccupancy: occupiedSeats,
            totalCapacity: totalSeats,
            overstayCount,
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
        dropoutRiskCount,
        facilityTicketsCount,
        hotLeadsCount: openEnquiriesCount,
      },
      birthdays: birthdayRows.map((b) => ({
        id: b.id,
        name: b.name,
        smartId: b.smart_id ?? 'PENDING',
        seat: b.seat ?? 'Unassigned',
        shift: b.shift ?? 'Full Day',
        branch: b.branch ?? 'Main Branch',
        phone: b.phone ?? 'N/A',
        age: b.age && b.age > 0 ? b.age : undefined,
      })),
    };
  }
}
