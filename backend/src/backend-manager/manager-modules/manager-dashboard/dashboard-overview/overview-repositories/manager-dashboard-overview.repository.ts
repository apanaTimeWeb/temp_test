// RESPONSIBILITY: Read-only SQL repository loading full or focused dashboard overview slices with tenant-TZ live shift selection.
// FLOW: service -> ManagerDashboardOverviewRepository -> PostgreSQL (seats, members, enquiries, shifts, branches)

import { Injectable } from '@nestjs/common';

import { MANAGER_DASHBOARD_OVERVIEW_LIMITS } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-constants/manager-dashboard-overview.constants.js';
import { buildOverviewMetricsSlice } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-mappers/manager-dashboard-overview-metrics.helper.js';
import { buildOverviewLiveShift } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-mappers/manager-dashboard-overview-shift.helper.js';
import {
  mapOverviewEnquiryStatus,
  mapOverviewSeatStatus,
  mapOverviewShiftLabel,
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

function buildBaseParams(libraryId: string, branchId?: string) {
  const params: unknown[] = [libraryId];
  const branchClause = branchId ? ` AND branch_id = $2::uuid` : '';
  const branchClauseM = branchId ? ` AND m.branch_id = $2::uuid` : '';
  const branchClauseS = branchId ? ` AND s.branch_id = $2::uuid` : '';
  if (branchId) params.push(branchId);
  return { params, branchClause, branchClauseM, branchClauseS };
}

/** [Scope: TENANT_DB] manager-dashboard-overview widget & slice repository. */
@Injectable()
export class ManagerDashboardOverviewRepository {
  constructor(private readonly countsRepo: ManagerDashboardOverviewCountsRepository) {}

  private fetchSeatsAndShift(manager: EntityManager, libraryId: string, branchId: string | undefined, businessDate: string) {
    const { params, branchClause, branchClauseS } = buildBaseParams(libraryId, branchId);
    const seatParams = [...params, businessDate, MANAGER_DASHBOARD_OVERVIEW_LIMITS.EXPIRING_SEAT_WINDOW_DAYS, MANAGER_DASHBOARD_OVERVIEW_LIMITS.SEAT_MAP_LIMIT];
    const dateIdx = params.length + 1;
    return Promise.all([
      manager.query(
        `SELECT s.seat_code, s.status::text AS status,
                EXISTS (
                  SELECT 1 FROM public.admin_members m
                   WHERE m.library_id = s.library_id AND m.branch_id = s.branch_id AND m.seat_id = s.id
                     AND m.deleted_at IS NULL AND m.status::text = 'ACTIVE'
                     AND m.expiry_date IS NOT NULL
                     AND m.expiry_date BETWEEN $${dateIdx}::date AND ($${dateIdx}::date + $${dateIdx + 1}::int)
                ) AS is_expiring
           FROM public.admin_seats s
          WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL${branchClauseS}
          ORDER BY
        CASE WHEN s.seat_code ~ '[0-9]+$' THEN REGEXP_REPLACE(s.seat_code, '[0-9]+$', '') ELSE s.seat_code END ASC,
        CASE WHEN s.seat_code ~ '[0-9]+$' THEN NULLIF(REGEXP_REPLACE(s.seat_code, '^.*[^0-9]', ''), '')::numeric ELSE NULL END ASC NULLS LAST,
        s.seat_code ASC, s.id ASC
          LIMIT $${dateIdx + 2}::int`,
        seatParams,
      ) as Promise<OverviewSeatMapRow[]>,
      manager.query(
        `SELECT name, start_time, end_time FROM public.admin_shifts
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND active = true${branchClause}
          ORDER BY start_time ASC, id ASC LIMIT 50`,
        params,
      ) as Promise<OverviewShiftRow[]>,
    ]);
  }

  private fetchRecentLists(manager: EntityManager, libraryId: string, branchId?: string) {
    const { params, branchClause, branchClauseM } = buildBaseParams(libraryId, branchId);
    const listParams = [...params, MANAGER_DASHBOARD_OVERVIEW_LIMITS.RECENT_LIST_LIMIT];
    const limitIdx = listParams.length;
    return Promise.all([
      manager.query(
        `SELECT m.name, m.member_code,
                COALESCE((
                  SELECT STRING_AGG(sh2.name, ' + ' ORDER BY sh2.start_time ASC, sh2.name ASC)
                    FROM public.admin_shifts sh2
                   WHERE sh2.library_id = m.library_id AND sh2.branch_id = m.branch_id AND sh2.deleted_at IS NULL
                     AND (sh2.id = m.shift_id OR sh2.id = ANY(COALESCE(m.additional_shift_ids, '{}'::uuid[])))
                ), sh.name) AS shift_name, m.status::text AS status
           FROM public.admin_members m
           LEFT JOIN public.admin_shifts sh
             ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
          WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL${branchClauseM}
          ORDER BY m.created_at DESC, m.id DESC LIMIT $${limitIdx}::int`,
        listParams,
      ) as Promise<OverviewRecentAdmissionRow[]>,
      manager.query(
        `SELECT id, name, phone, status::text AS status FROM public.admin_enquiries
          WHERE library_id = $1::uuid AND deleted_at IS NULL${branchClause}
          ORDER BY created_at DESC, id DESC LIMIT $${limitIdx}::int`,
        listParams,
      ) as Promise<OverviewRecentEnquiryRow[]>,
    ]);
  }

  async getKpis(manager: EntityManager, libraryId: string, branchId: string | undefined, range: OverviewDateRange): Promise<ManagerDashboardOverviewDomain> {
    const counts = await this.countsRepo.fetchCounts(manager, libraryId, branchId, range);
    return { ...buildOverviewMetricsSlice(counts, range, true), seatData: [], recentAdmissions: [], recentEnquiries: [] };
  }

  async getQuickStats(manager: EntityManager, libraryId: string, branchId: string | undefined, range: OverviewDateRange): Promise<ManagerDashboardOverviewDomain> {
    const counts = await this.countsRepo.fetchCounts(manager, libraryId, branchId, range);
    return { ...buildOverviewMetricsSlice(counts, range, false), seatData: [], recentAdmissions: [], recentEnquiries: [] };
  }

  async getRecentActivity(manager: EntityManager, libraryId: string, branchId?: string): Promise<ManagerDashboardOverviewDomain> {
    const [admissionRows, enquiryRows] = await this.fetchRecentLists(manager, libraryId, branchId);
    return {
      kpiData: [], seatData: [], actionItems: [],
      recentAdmissions: admissionRows.map((row) => ({ name: row.name, smartId: row.member_code ?? 'PENDING', shift: mapOverviewShiftLabel(row.shift_name), ...(row.status ? { status: row.status } : {}) })),
      recentEnquiries: enquiryRows.map((row) => ({ id: row.id, name: row.name, phone: row.phone ?? '', status: mapOverviewEnquiryStatus(row.status) })),
    };
  }

  async getOccupancySummary(
    manager: EntityManager,
    libraryId: string,
    branchId: string | undefined,
    businessDate: string,
    currentTimeHHMM?: string,
  ): Promise<ManagerDashboardOverviewDomain> {
    const [occ, [seatRows, shiftRows]] = await Promise.all([
      this.countsRepo.fetchOccupancyCounts(manager, libraryId, branchId, businessDate),
      this.fetchSeatsAndShift(manager, libraryId, branchId, businessDate),
    ]);
    return {
      kpiData: [], actionItems: [], recentAdmissions: [], recentEnquiries: [],
      seatData: seatRows.map((row) => ({ id: row.seat_code, status: mapOverviewSeatStatus(row.status, Boolean(row.is_expiring)) })),
      liveShift: buildOverviewLiveShift(shiftRows, Number(occ.occupied_seats ?? 0), Number(occ.total_seats ?? 0), Number(occ.overstay_count ?? 0), currentTimeHHMM),
    };
  }

  async getOverview(manager: EntityManager, libraryId: string, branchId: string | undefined, range: OverviewDateRange): Promise<ManagerDashboardOverviewDomain> {
    const { params, branchClauseM } = buildBaseParams(libraryId, branchId);
    const bdayParams = [...params, range.businessDate, MANAGER_DASHBOARD_OVERVIEW_LIMITS.BIRTHDAYS_LIMIT];
    const bdayDateIdx = params.length + 1;
    const [counts, [seatRows, shiftRows], [admissionRows, enquiryRows], birthdayRows] = await Promise.all([
      this.countsRepo.fetchCounts(manager, libraryId, branchId, range),
      this.fetchSeatsAndShift(manager, libraryId, branchId, range.businessDate),
      this.fetchRecentLists(manager, libraryId, branchId),
      manager.query(
        `SELECT m.id, m.name, m.member_code AS smart_id, s.seat_code AS seat,
                COALESCE((
                  SELECT STRING_AGG(sh2.name, ' + ' ORDER BY sh2.start_time ASC, sh2.name ASC)
                    FROM public.admin_shifts sh2
                   WHERE sh2.library_id = m.library_id AND sh2.branch_id = m.branch_id AND sh2.deleted_at IS NULL
                     AND (sh2.id = m.shift_id OR sh2.id = ANY(COALESCE(m.additional_shift_ids, '{}'::uuid[])))
                ), sh.name) AS shift, b.name AS branch, m.phone,
                CASE WHEN m.dob IS NOT NULL THEN EXTRACT(YEAR FROM AGE($${bdayDateIdx}::date, m.dob))::int ELSE NULL END AS age
           FROM public.admin_members m
           LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
           LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
           LEFT JOIN public.branches b ON b.id = m.branch_id AND b.library_id = m.library_id AND b.deleted_at IS NULL
          WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.status::text = 'ACTIVE' AND m.dob IS NOT NULL
            AND EXTRACT(MONTH FROM m.dob) = EXTRACT(MONTH FROM $${bdayDateIdx}::date)
            AND EXTRACT(DAY FROM m.dob) = EXTRACT(DAY FROM $${bdayDateIdx}::date)${branchClauseM}
          ORDER BY m.name ASC, m.id ASC LIMIT $${bdayDateIdx + 1}::int`,
        bdayParams,
      ) as Promise<OverviewBirthdayRow[]>,
    ]);
    return {
      ...buildOverviewMetricsSlice(counts, range, true),
      seatData: seatRows.map((row) => ({ id: row.seat_code, status: mapOverviewSeatStatus(row.status, Boolean(row.is_expiring)) })),
      recentAdmissions: admissionRows.map((row) => ({ name: row.name, smartId: row.member_code ?? 'PENDING', shift: mapOverviewShiftLabel(row.shift_name), ...(row.status ? { status: row.status } : {}) })),
      recentEnquiries: enquiryRows.map((row) => ({ id: row.id, name: row.name, phone: row.phone ?? '', status: mapOverviewEnquiryStatus(row.status) })),
      liveShift: buildOverviewLiveShift(shiftRows, Number(counts.occupied_seats ?? 0), Number(counts.total_seats ?? 0), Number(counts.overstay_count ?? 0), range.currentTimeHHMM),
      birthdays: birthdayRows.map((b) => ({
        id: b.id, name: b.name, smartId: b.smart_id ?? 'PENDING', seat: b.seat ?? '',
        shift: b.shift ?? '', branch: b.branch ?? '', phone: b.phone ?? '',
        age: b.age && b.age > 0 ? b.age : undefined,
      })),
    };
  }
}
