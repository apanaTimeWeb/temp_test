// RESPONSIBILITY: Parameterized SQL repository aggregating manager dashboard analytics reports with signed BigInt precision and monetary ratios.
// FLOW: ManagerDashboardReportsService -> ManagerDashboardReportsRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import {
  minorToMajorRounded,
  parseSignedMinorInt,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-mappers/manager-dashboard-reports.mapper.js';
import { ManagerDashboardReportsRepositoryBase } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-repositories/manager-dashboard-reports-base.repository.js';
import {
  buildSqlQuery1,
  buildSqlQuery2,
  buildSqlQuery3,
  buildSqlQuery4,
  buildSqlQuery5,
  buildSqlQuery6,
  buildSqlQuery7,
  buildSqlQuery8,
  buildSqlQuery9,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-repositories/manager-dashboard-reports-sql.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerDashboardReportsDomain } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-domain/manager-dashboard-reports.domain.js';
import type {
  AbsenteeRow,
  AttendanceTrendRow,
  ComplaintCategoryRow,
  ConversionRow,
  GrowthRow,
  LockerSummaryRow,
  MaintenanceRow,
  ShiftOccupancyRow,
  SummaryCountsRow,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-repositories/manager-dashboard-reports-rows.types.js';
import type { ManagerDashboardReportsResolvedBounds } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-types/manager-dashboard-reports.types.js';

function computeInclusiveDays(startDate: string, endDate: string): number {
  const [sy, sm, sd] = startDate.split('-').map(Number);
  const [ey, em, ed] = endDate.split('-').map(Number);
  const startMs = Date.UTC(sy, sm - 1, sd);
  const endMs = Date.UTC(ey, em - 1, ed);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) return 30;
  return Math.max(1, Math.floor((endMs - startMs) / 86_400_000) + 1);
}

function computeMonetaryCollectionPct(
  collectedRaw: string,
  students: number,
  monthlyPriceRaw: string,
  inclusiveDays = 30,
): number | null {
  if (students <= 0) return null;
  const collected = BigInt(collectedRaw || '0');
  const days = BigInt(Math.max(1, inclusiveDays));
  const expectedNum = BigInt(students) * BigInt(monthlyPriceRaw || '0') * days;
  const expected = expectedNum > 0n ? (expectedNum + 15n) / 30n : 0n;
  if (expected <= 0n) return collected > 0n ? null : 0;
  if (collected <= 0n) return 0;
  const pct = Number((collected * 100n) / expected);
  return Math.min(100, Math.max(0, pct));
}

function formatComplaintStatusLabel(raw: string): string {
  const key = raw.trim().toUpperCase();
  const map: Record<string, string> = {
    OPEN: 'Open',
    IN_PROGRESS: 'In Progress',
    RESOLVED: 'Resolved',
    CLOSED: 'Closed',
    ESCALATED: 'Escalated',
  };
  return map[key] ?? (raw.trim() || 'Open');
}

/**
 * [Scope: TENANT_DB] manager-dashboard-reports.repository implementation.
 */
@Injectable()
export class ManagerDashboardReportsRepository extends ManagerDashboardReportsRepositoryBase {
  async getReports(
    manager: EntityManager,
    libraryId: string,
    bounds: ManagerDashboardReportsResolvedBounds,
    branchId?: string,
    timezone = 'Asia/Kolkata',
  ): Promise<ManagerDashboardReportsDomain> {
    const rangeParams: unknown[] = [libraryId, bounds.startDate, bounds.endDate];
    let rangedBranchFilter = '';
    let rangedBranchFilterAliasM = '';
    let rangedBranchFilterAliasSh = '';
    let rangedBranchFilterAliasLog = '';
    let rangedBranchFilterAliasSeat = '';
    if (branchId) {
      rangeParams.push(branchId);
      const rangeIdx = rangeParams.length;
      rangedBranchFilter = ` AND branch_id = $${rangeIdx}::uuid`;
      rangedBranchFilterAliasM = ` AND m.branch_id = $${rangeIdx}::uuid`;
      rangedBranchFilterAliasSh = ` AND sh.branch_id = $${rangeIdx}::uuid`;
      rangedBranchFilterAliasLog = ` AND l.branch_id = $${rangeIdx}::uuid`;
      rangedBranchFilterAliasSeat = ` AND s.branch_id = $${rangeIdx}::uuid`;
    }
    const tzRangeParams = [...rangeParams, timezone];
    const tzIdx = tzRangeParams.length;

    const [
      summaryRows, shiftRows, growthRows, attendanceTrendRows,
      absenteeRows, complaintRows, conversionRows, lockerRows, maintenanceRows,
    ] = await Promise.all([
      manager.query(buildSqlQuery1(rangedBranchFilter), rangeParams) as Promise<SummaryCountsRow[]>,
      manager.query(buildSqlQuery2(rangedBranchFilterAliasSh, tzIdx), tzRangeParams) as Promise<ShiftOccupancyRow[]>,
      manager.query(buildSqlQuery3(rangedBranchFilter), rangeParams) as Promise<GrowthRow[]>,
      manager.query(buildSqlQuery4(rangedBranchFilter), rangeParams) as Promise<AttendanceTrendRow[]>,
      manager.query(buildSqlQuery5(rangedBranchFilterAliasM), rangeParams) as Promise<AbsenteeRow[]>,
      manager.query(buildSqlQuery6(rangedBranchFilter, tzIdx), tzRangeParams) as Promise<ComplaintCategoryRow[]>,
      manager.query(buildSqlQuery7(rangedBranchFilter, tzIdx), tzRangeParams) as Promise<ConversionRow[]>,
      manager.query(buildSqlQuery8(rangedBranchFilter), rangeParams) as Promise<LockerSummaryRow[]>,
      manager.query(buildSqlQuery9(rangedBranchFilterAliasLog, rangedBranchFilterAliasSeat, tzIdx), tzRangeParams) as Promise<MaintenanceRow[]>,
    ]);

    const rangeDays = computeInclusiveDays(bounds.startDate, bounds.endDate);
    const summary = summaryRows[0] ?? { total_students: 0, avg_attendance_pct: 0, new_admissions: 0, open_enquiries: 0 };
    const lockerTotal = Number(lockerRows[0]?.total ?? 0);
    const lockerOccupied = Math.min(lockerTotal, Number(lockerRows[0]?.occupied ?? 0));
    const lockerPct = lockerTotal > 0 ? Math.min(100, Math.round((lockerOccupied / lockerTotal) * 100)) : 0;

    return {
      kpiCards: [
        { title: 'Active Members', value: String(Number(summary.total_students)), icon: 'Users' },
        { title: 'Avg Attendance', value: `${Math.min(100, Math.max(0, Number(summary.avg_attendance_pct)))}%`, icon: 'CalendarCheck' },
        { title: 'New Admissions', value: String(Number(summary.new_admissions)), icon: 'UserPlus' },
        { title: 'Open Enquiries', value: String(Number(summary.open_enquiries)), icon: 'Phone' },
      ],
      occupancyData: shiftRows.map((row) => {
        const cap = Number(row.capacity);
        const students = Number(row.students_count);
        return { name: row.shift_name, value: cap > 0 ? Math.min(100, Math.round((students / cap) * 100)) : 0 };
      }),
      growthData: growthRows.map((row) => ({ date: row.period_label, joined: Number(row.joined), exited: Number(row.exited) })),
      attendanceData: attendanceTrendRows.map((row) => ({ day: row.day_label, avg: Math.min(100, Math.max(0, Number(row.avg_pct))) })),
      absenteesChartData: absenteeRows.slice(0, 6).map((row) => ({ name: row.name, absences: Number(row.consecutive_absent_days) })),
      complaintsData: complaintRows.map((row) => ({ name: formatComplaintStatusLabel(row.status ?? row.category ?? 'OPEN'), value: Number(row.total) })),
      absenteeRows: absenteeRows.map((row) => ({
        id: row.id, name: row.name, smartId: row.member_code ?? 'PENDING',
        shift: row.shift_name ?? 'Unassigned', daysAbsent: Number(row.consecutive_absent_days), lastPresent: row.last_present ?? '',
      })),
      conversionRows: conversionRows.map((row) => {
        const newEnq = Number(row.new_enq);
        const converted = Number(row.converted);
        const rate = newEnq > 0 ? Math.min(100, Math.round((converted / newEnq) * 100)) : 0;
        return { month: row.month_label, newEnq, converted, rate: `${rate}%` };
      }),
      seatRows: shiftRows.map((row) => {
        const cap = Number(row.capacity);
        const students = Number(row.students_count);
        const pct = cap > 0 ? Math.min(100, Math.round((students / cap) * 100)) : 0;
        return { shift: row.shift_name, occupancy: `${pct}%`, avgDuration: `${row.start_time} - ${row.end_time}` };
      }),
      lockerRows: [{ type: 'All Lockers', occupied: lockerOccupied, total: lockerTotal, pct: `${lockerPct}%` }],
      maintenanceRows: maintenanceRows.map((row) => ({
        id: row.id, item: row.item_name?.trim() || 'Maintenance Order',
        location: row.location_name ?? '', reported: row.reported_date ?? '',
        status: row.status, priority: null,
      })),
      shiftProfitabilityRows: shiftRows.map((row) => {
        const students = Number(row.students_count);
        const priceRaw = row.monthly_price_minor ?? '0';
        const collectedRaw = row.actual_collected_minor ?? '0';
        const activeCollectedRaw = row.active_collected_minor ?? collectedRaw;
        const totalMinorBig = BigInt(collectedRaw || '0');
        const activeMinorBig = BigInt(activeCollectedRaw || '0');
        const inactiveMinorBig = totalMinorBig - activeMinorBig;
        const collPct = computeMonetaryCollectionPct(activeCollectedRaw, students, priceRaw, rangeDays);
        const marginRating = collPct === null ? null : collPct >= 85 ? 'High' : collPct >= 60 ? 'Good' : 'Moderate';
        return {
          shift: row.shift_name, timing: `${row.start_time} - ${row.end_time}`, studentsCount: students,
          ...(row.total_members_count !== undefined ? { totalMembersCount: Number(row.total_members_count) } : {}),
          monthlyRate: minorToMajorRounded(priceRaw), monthlyRateMinor: parseSignedMinorInt(priceRaw),
          grossRevenue: minorToMajorRounded(collectedRaw), grossRevenueMinor: parseSignedMinorInt(collectedRaw),
          ...(row.active_collected_minor !== undefined
            ? {
                activeCollectedMinor: parseSignedMinorInt(activeCollectedRaw),
                inactiveCollectedMinor: parseSignedMinorInt(inactiveMinorBig.toString()),
              }
            : {}),
          currency: row.currency ?? 'INR', collectionRate: collPct === null ? null : `${collPct}%`, marginRating,
        };
      }),
    };
  }
}
