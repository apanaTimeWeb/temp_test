// RESPONSIBILITY: Parameterized SQL repository aggregating manager dashboard analytics reports.
// FLOW: ManagerDashboardReportsService -> ManagerDashboardReportsRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { buildSqlQuery1, buildSqlQuery2, buildSqlQuery3, buildSqlQuery4, buildSqlQuery5, buildSqlQuery6, buildSqlQuery7, buildSqlQuery8, buildSqlQuery9 } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-repositories/manager-dashboard-reports-sql.helper.js';
import { ManagerDashboardReportsRepositoryBase } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-repositories/manager-dashboard-reports-base.repository.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerDashboardReportRange,
  ManagerDashboardReportsDomain,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-domain/manager-dashboard-reports.domain.js';
import type { SummaryCountsRow, ShiftOccupancyRow, GrowthRow, AttendanceTrendRow, AbsenteeRow, ComplaintCategoryRow, ConversionRow, LockerSummaryRow, MaintenanceRow } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-repositories/manager-dashboard-reports-rows.types.js';

/**
 * [Scope: TENANT_DB] manager-dashboard-reports.repository implementation.
 */
@Injectable()
export class ManagerDashboardReportsRepository extends ManagerDashboardReportsRepositoryBase {
  async getReports(
    manager: EntityManager,
    libraryId: string,
    range: ManagerDashboardReportRange,
    branchId?: string,
    customWindow?: { startDate?: string; endDate?: string },
  ): Promise<ManagerDashboardReportsDomain> {
    const bounds = this.resolveDateBounds(range, customWindow);
    const baseParams: unknown[] = [libraryId];
    const rangeParams: unknown[] = [libraryId, bounds.startDate, bounds.endDate];
    let branchFilter = '';
    let branchFilterAliasM = '';
    let branchFilterAliasSh = '';
    let rangedBranchFilter = '';
    let rangedBranchFilterAliasLog = '';
    if (branchId) {
      baseParams.push(branchId);
      const baseIdx = baseParams.length;
      branchFilter = ` AND branch_id = $${baseIdx}::uuid`;
      branchFilterAliasM = ` AND m.branch_id = $${baseIdx}::uuid`;
      branchFilterAliasSh = ` AND sh.branch_id = $${baseIdx}::uuid`;

      rangeParams.push(branchId);
      const rangeIdx = rangeParams.length;
      rangedBranchFilter = ` AND branch_id = $${rangeIdx}::uuid`;
      rangedBranchFilterAliasLog = ` AND l.branch_id = $${rangeIdx}::uuid`;
    }
    const summaryRows = (await manager.query(
      buildSqlQuery1(rangedBranchFilter),
      rangeParams,
    )) as SummaryCountsRow[];
    const summary = summaryRows[0] ?? {
      total_students: 0,
      avg_attendance_pct: 0,
      new_admissions: 0,
      open_enquiries: 0,
    };
    const shiftRows = (await manager.query(
      buildSqlQuery2(branchFilterAliasSh),
      baseParams,
    )) as ShiftOccupancyRow[];
    const growthRows = (await manager.query(
      buildSqlQuery3(rangedBranchFilter),
      rangeParams,
    )) as GrowthRow[];
    const attendanceTrendRows = (await manager.query(
      buildSqlQuery4(rangedBranchFilter),
      rangeParams,
    )) as AttendanceTrendRow[];
    const absenteeRows = (await manager.query(
      buildSqlQuery5(branchFilterAliasM),
      baseParams,
    )) as AbsenteeRow[];
    const complaintRows = (await manager.query(
      buildSqlQuery6(rangedBranchFilter),
      rangeParams,
    )) as ComplaintCategoryRow[];
    const conversionRows = (await manager.query(
      buildSqlQuery7(rangedBranchFilter),
      rangeParams,
    )) as ConversionRow[];
    const lockerRows = (await manager.query(
      buildSqlQuery8(branchFilter),
      baseParams,
    )) as LockerSummaryRow[];
    const maintenanceRows = (await manager.query(
      buildSqlQuery9(rangedBranchFilterAliasLog),
      rangeParams,
    )) as MaintenanceRow[];
    const locker = lockerRows[0] ?? { total: 0, occupied: 0 };
    const lockerPct = locker.total > 0 ? Math.round((locker.occupied / locker.total) * 100) : 0;
    return {
      kpiCards: [
        { title: 'Active Members', value: String(summary.total_students), icon: 'Users' },
        { title: 'Avg Attendance', value: `${summary.avg_attendance_pct}%`, icon: 'CalendarCheck' },
        { title: 'New Admissions', value: String(summary.new_admissions), icon: 'UserPlus' },
        { title: 'Open Enquiries', value: String(summary.open_enquiries), icon: 'Phone' },
      ],
      occupancyData: shiftRows.map((row) => {
        const pct = row.capacity > 0 ? Math.min(100, Math.round((row.students_count / row.capacity) * 100)) : 0;
        return { name: row.shift_name, value: pct };
      }),
      growthData: growthRows
        .slice()
        .reverse()
        .map((row) => ({ date: row.period_label, joined: row.joined, exited: row.exited })),
      attendanceData: attendanceTrendRows.map((row) => ({
        day: row.day_label,
        avg: Math.min(100, Math.max(0, row.avg_pct)),
      })),
      absenteesChartData: absenteeRows.slice(0, 6).map((row) => ({
        name: row.name,
        absences: row.consecutive_absent_days,
      })),
      complaintsData: complaintRows.map((row) => ({ name: row.category, value: row.total })),
      absenteeRows: absenteeRows.map((row) => ({
        name: row.name,
        smartId: row.member_code,
        shift: row.shift_name ?? 'Unassigned',
        daysAbsent: row.consecutive_absent_days,
        lastPresent: row.last_present ?? 'N/A',
      })),
      conversionRows: conversionRows.map((row) => {
        const rate = row.new_enq > 0 ? Math.round((row.converted / row.new_enq) * 100) : 0;
        return { month: row.month_label, newEnq: row.new_enq, converted: row.converted, rate: `${rate}%` };
      }),
      seatRows: shiftRows.map((row) => {
        const pct = row.capacity > 0 ? Math.min(100, Math.round((row.students_count / row.capacity) * 100)) : 0;
        return { shift: row.shift_name, occupancy: `${pct}%`, avgDuration: `${row.start_time} - ${row.end_time}` };
      }),
      lockerRows: [
        {
          type: 'All Lockers',
          occupied: locker.occupied,
          total: locker.total,
          pct: `${lockerPct}%`,
        },
      ],
      maintenanceRows: maintenanceRows.map((row) => ({
        item: row.item_name?.trim() || 'Maintenance Order',
        location: row.location_name ?? 'Main Hall',
        reported: row.reported_date || new Date().toISOString().slice(0, 10),
        priority: row.status === 'OPEN' || row.status === 'PENDING' ? 'High' : row.status === 'IN_PROGRESS' ? 'Medium' : 'Low',
      })),
      shiftProfitabilityRows: shiftRows.map((row) => {
        const monthlyRate = Math.round(Number(row.monthly_price_minor) / 100);
        const grossRevenue = monthlyRate * row.students_count;
        const collPct = row.students_count > 0 ? Math.round((row.paid_students / row.students_count) * 100) : 0;
        const marginRating = collPct >= 85 ? 'High' : collPct >= 60 ? 'Good' : 'Moderate';
        return {
          shift: row.shift_name,
          timing: `${row.start_time} - ${row.end_time}`,
          studentsCount: row.students_count,
          monthlyRate,
          grossRevenue,
          collectionRate: `${collPct}%`,
          marginRating,
        };
      }),
    };
  }
}