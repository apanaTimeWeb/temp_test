// RESPONSIBILITY: Parameterized SQL repository aggregating manager dashboard analytics reports with BigInt precision.
// FLOW: ManagerDashboardReportsService -> ManagerDashboardReportsRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { minorToMajorRounded } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-mappers/manager-dashboard-reports.mapper.js';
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
  ): Promise<ManagerDashboardReportsDomain> {
    const baseParams: unknown[] = [libraryId];
    const rangeParams: unknown[] = [libraryId, bounds.startDate, bounds.endDate];
    let branchFilter = '';
    let branchFilterAliasM = '';
    let rangedBranchFilter = '';
    let rangedBranchFilterAliasSh = '';
    let rangedBranchFilterAliasLog = '';
    if (branchId) {
      baseParams.push(branchId);
      const baseIdx = baseParams.length;
      branchFilter = ` AND branch_id = $${baseIdx}::uuid`;
      branchFilterAliasM = ` AND m.branch_id = $${baseIdx}::uuid`;

      rangeParams.push(branchId);
      const rangeIdx = rangeParams.length;
      rangedBranchFilter = ` AND branch_id = $${rangeIdx}::uuid`;
      rangedBranchFilterAliasSh = ` AND sh.branch_id = $${rangeIdx}::uuid`;
      rangedBranchFilterAliasLog = ` AND l.branch_id = $${rangeIdx}::uuid`;
    }

    const [
      summaryRows,
      shiftRows,
      growthRows,
      attendanceTrendRows,
      absenteeRows,
      complaintRows,
      conversionRows,
      lockerRows,
      maintenanceRows,
    ] = await Promise.all([
      manager.query(buildSqlQuery1(rangedBranchFilter), rangeParams) as Promise<SummaryCountsRow[]>,
      manager.query(buildSqlQuery2(rangedBranchFilterAliasSh), rangeParams) as Promise<ShiftOccupancyRow[]>,
      manager.query(buildSqlQuery3(rangedBranchFilter), rangeParams) as Promise<GrowthRow[]>,
      manager.query(buildSqlQuery4(rangedBranchFilter), rangeParams) as Promise<AttendanceTrendRow[]>,
      manager.query(buildSqlQuery5(branchFilterAliasM), baseParams) as Promise<AbsenteeRow[]>,
      manager.query(buildSqlQuery6(rangedBranchFilter), rangeParams) as Promise<ComplaintCategoryRow[]>,
      manager.query(buildSqlQuery7(rangedBranchFilter), rangeParams) as Promise<ConversionRow[]>,
      manager.query(buildSqlQuery8(branchFilter), baseParams) as Promise<LockerSummaryRow[]>,
      manager.query(buildSqlQuery9(rangedBranchFilterAliasLog), rangeParams) as Promise<MaintenanceRow[]>,
    ]);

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
      growthData: growthRows.slice().reverse().map((row) => ({
        date: row.period_label,
        joined: Number(row.joined),
        exited: Number(row.exited),
      })),
      attendanceData: attendanceTrendRows.map((row) => ({
        day: row.day_label,
        avg: Math.min(100, Math.max(0, Number(row.avg_pct))),
      })),
      absenteesChartData: absenteeRows.slice(0, 6).map((row) => ({
        name: row.name,
        absences: Number(row.consecutive_absent_days),
      })),
      complaintsData: complaintRows.map((row) => ({ name: row.category, value: Number(row.total) })),
      absenteeRows: absenteeRows.map((row) => ({
        name: row.name,
        smartId: row.member_code ?? 'PENDING',
        shift: row.shift_name ?? 'Unassigned',
        daysAbsent: Number(row.consecutive_absent_days),
        lastPresent: row.last_present ?? 'N/A',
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
        item: row.item_name?.trim() || 'Maintenance Order',
        location: row.location_name ?? 'Main Hall',
        reported: row.reported_date || bounds.endDate,
        priority: row.status === 'PENDING' ? 'High' : row.status === 'IN_PROGRESS' ? 'Medium' : 'Low',
      })),
      shiftProfitabilityRows: shiftRows.map((row) => {
        const students = Number(row.students_count);
        const paid = Number(row.paid_students);
        const monthlyRate = minorToMajorRounded(row.monthly_price_minor);
        const grossRevenue = minorToMajorRounded(row.actual_collected_minor ?? '0');
        const collPct = students > 0 ? Math.min(100, Math.round((paid / students) * 100)) : 0;
        const marginRating = collPct >= 85 ? 'High' : collPct >= 60 ? 'Good' : 'Moderate';
        return { shift: row.shift_name, timing: `${row.start_time} - ${row.end_time}`, studentsCount: students, monthlyRate, grossRevenue, collectionRate: `${collPct}%`, marginRating };
      }),
    };
  }
}
