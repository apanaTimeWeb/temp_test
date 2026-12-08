// RESPONSIBILITY: Parameterized SQL repository aggregating manager dashboard analytics reports.
import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type {
  ManagerDashboardReportRange,
  ManagerDashboardReportsDomain,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-domain/manager-dashboard-reports.domain.js';

interface SummaryCountsRow {
  total_students: number;
  avg_attendance_pct: number;
  new_admissions: number;
  open_enquiries: number;
}

interface ShiftOccupancyRow {
  shift_name: string;
  start_time: string;
  end_time: string;
  capacity: number;
  monthly_price_minor: string;
  students_count: number;
  paid_students: number;
}

interface GrowthRow {
  period_label: string;
  joined: number;
  exited: number;
}

interface AttendanceTrendRow {
  day_label: string;
  avg_pct: number;
}

interface AbsenteeRow {
  name: string;
  member_code: string;
  shift_name: string | null;
  consecutive_absent_days: number;
  last_present: string | null;
}

interface ComplaintCategoryRow {
  category: string;
  total: number;
}

interface ConversionRow {
  month_label: string;
  new_enq: number;
  converted: number;
}

interface LockerSummaryRow {
  total: number;
  occupied: number;
}

interface MaintenanceRow {
  item_name: string;
  location_name: string | null;
  reported_date: string;
  status: string;
}

@Injectable()
export class ManagerDashboardReportsRepository {
  private getStartDateExpr(range: ManagerDashboardReportRange): string {
    switch (range) {
      case 'This Week':
        return `(CURRENT_DATE - INTERVAL '6 days')::date`;
      case 'Last 30 Days':
        return `(CURRENT_DATE - INTERVAL '29 days')::date`;
      case 'This Month':
      default:
        return `date_trunc('month', CURRENT_DATE)::date`;
    }
  }

  async getReports(
    manager: EntityManager,
    gymId: string,
    range: ManagerDashboardReportRange,
    branchId?: string,
  ): Promise<ManagerDashboardReportsDomain> {
    const startExpr = this.getStartDateExpr(range);
    const params: unknown[] = [gymId];
    let branchFilter = '';
    let branchFilterAliasM = '';
    let branchFilterAliasSh = '';
    let branchFilterAliasLog = '';
    if (branchId) {
      params.push(branchId);
      const idx = params.length;
      branchFilter = ` AND branch_id = $${idx}::uuid`;
      branchFilterAliasM = ` AND m.branch_id = $${idx}::uuid`;
      branchFilterAliasSh = ` AND sh.branch_id = $${idx}::uuid`;
      branchFilterAliasLog = ` AND l.branch_id = $${idx}::uuid`;
    }

    const summaryRows = (await manager.query(
      `SELECT
        (SELECT COUNT(*)::int FROM public.admin_members
          WHERE gym_id = $1::uuid AND deleted_at IS NULL AND status = 'ACTIVE'${branchFilter}) AS total_students,
        COALESCE((
          SELECT ROUND(
            (COUNT(*) FILTER (WHERE status IN ('PRESENT', 'CHECKED_IN', 'CHECKED_OUT', 'OVERSTAY'))::numeric
              / NULLIF(COUNT(*), 0)) * 100
          )::int
          FROM public.manager_member_attendances
          WHERE gym_id = $1::uuid AND deleted_at IS NULL AND attendance_date >= ${startExpr}${branchFilter}
        ), 0) AS avg_attendance_pct,
        (SELECT COUNT(*)::int FROM public.admin_members
          WHERE gym_id = $1::uuid AND deleted_at IS NULL AND join_date >= ${startExpr}${branchFilter}) AS new_admissions,
        (SELECT COUNT(*)::int FROM public.admin_enquiries
          WHERE gym_id = $1::uuid AND deleted_at IS NULL AND status IN ('NEW', 'FOLLOW_UP', 'VISITED')${branchFilter}) AS open_enquiries`,
      params,
    )) as SummaryCountsRow[];

    const summary = summaryRows[0] ?? {
      total_students: 0,
      avg_attendance_pct: 0,
      new_admissions: 0,
      open_enquiries: 0,
    };

    const shiftRows = (await manager.query(
      `SELECT
        sh.name AS shift_name,
        sh.start_time,
        sh.end_time,
        COALESCE(sh.capacity, 0)::int AS capacity,
        COALESCE(sh.monthly_price_minor, 0)::text AS monthly_price_minor,
        COUNT(m.id) FILTER (WHERE m.deleted_at IS NULL AND m.status = 'ACTIVE')::int AS students_count,
        COUNT(m.id) FILTER (WHERE m.deleted_at IS NULL AND m.status = 'ACTIVE' AND m.fee_status = 'PAID')::int AS paid_students
       FROM public.admin_shifts sh
       LEFT JOIN public.admin_members m ON m.shift_id = sh.id AND m.gym_id = sh.gym_id
      WHERE sh.gym_id = $1::uuid AND sh.deleted_at IS NULL${branchFilterAliasSh}
      GROUP BY sh.id, sh.name, sh.start_time, sh.end_time, sh.capacity, sh.monthly_price_minor
      ORDER BY sh.start_time ASC`,
      params,
    )) as ShiftOccupancyRow[];

    const growthRows = (await manager.query(
      `SELECT
        TO_CHAR(d::date, 'DD Mon') AS period_label,
        (SELECT COUNT(*)::int FROM public.admin_members
          WHERE gym_id = $1::uuid AND deleted_at IS NULL AND join_date = d::date${branchFilter}) AS joined,
        (SELECT COUNT(*)::int FROM public.admin_members
          WHERE gym_id = $1::uuid AND deleted_at IS NULL AND status IN ('EXPIRED', 'SUSPENDED')
            AND expiry_date = d::date${branchFilter}) AS exited
       FROM generate_series(${startExpr}, CURRENT_DATE, INTERVAL '1 day') d
      ORDER BY d::date DESC
      LIMIT 7`,
      params,
    )) as GrowthRow[];

    const attendanceTrendRows = (await manager.query(
      `SELECT
        TO_CHAR(d::date, 'Dy') AS day_label,
        COALESCE((
          SELECT ROUND(
            (COUNT(*) FILTER (WHERE status IN ('PRESENT', 'CHECKED_IN', 'CHECKED_OUT', 'OVERSTAY'))::numeric
              / NULLIF(COUNT(*), 0)) * 100
          )::int
          FROM public.manager_member_attendances
          WHERE gym_id = $1::uuid AND deleted_at IS NULL AND attendance_date = d::date${branchFilter}
        ), 0) AS avg_pct
       FROM generate_series((CURRENT_DATE - INTERVAL '6 days')::date, CURRENT_DATE, INTERVAL '1 day') d
      ORDER BY d::date ASC`,
      params,
    )) as AttendanceTrendRow[];

    const absenteeRows = (await manager.query(
      `SELECT
        m.name,
        m.member_code,
        sh.name AS shift_name,
        COALESCE(m.consecutive_absent_days, 0)::int AS consecutive_absent_days,
        (SELECT MAX(a.attendance_date)::text
           FROM public.manager_member_attendances a
          WHERE a.gym_id = m.gym_id AND a.member_id = m.id AND a.deleted_at IS NULL
            AND a.status IN ('PRESENT', 'CHECKED_IN', 'CHECKED_OUT')) AS last_present
       FROM public.admin_members m
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.deleted_at IS NULL
      WHERE m.gym_id = $1::uuid AND m.deleted_at IS NULL AND m.status = 'ACTIVE'
        AND m.consecutive_absent_days > 0${branchFilterAliasM}
      ORDER BY m.consecutive_absent_days DESC, m.name ASC
      LIMIT 10`,
      params,
    )) as AbsenteeRow[];

    const complaintRows = (await manager.query(
      `SELECT COALESCE(NULLIF(BTRIM(category), ''), 'General') AS category, COUNT(*)::int AS total
         FROM public.admin_complaints
        WHERE gym_id = $1::uuid AND deleted_at IS NULL${branchFilter}
        GROUP BY 1
        ORDER BY total DESC`,
      params,
    )) as ComplaintCategoryRow[];

    const conversionRows = (await manager.query(
      `SELECT
        TO_CHAR(date_trunc('month', COALESCE(enquiry_date, created_at::date)), 'Mon YYYY') AS month_label,
        COUNT(*)::int AS new_enq,
        COUNT(*) FILTER (WHERE status = 'CONVERTED')::int AS converted
       FROM public.admin_enquiries
      WHERE gym_id = $1::uuid AND deleted_at IS NULL${branchFilter}
      GROUP BY date_trunc('month', COALESCE(enquiry_date, created_at::date))
      ORDER BY date_trunc('month', COALESCE(enquiry_date, created_at::date)) DESC
      LIMIT 6`,
      params,
    )) as ConversionRow[];

    const lockerRows = (await manager.query(
      `SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status IN ('OCCUPIED', 'ALLOTTED'))::int AS occupied
       FROM public.admin_lockers
      WHERE gym_id = $1::uuid AND deleted_at IS NULL${branchFilter}`,
      params,
    )) as LockerSummaryRow[];

    const maintenanceRows = (await manager.query(
      `SELECT
        COALESCE(a.name, l.issue) AS item_name,
        a.location_within_branch AS location_name,
        l.reported_date::text AS reported_date,
        l.status
       FROM public.manager_asset_maintenance_logs l
       LEFT JOIN public.admin_assets a ON a.id = l.asset_id AND a.deleted_at IS NULL
      WHERE l.gym_id = $1::uuid AND l.deleted_at IS NULL${branchFilterAliasLog}
      ORDER BY l.reported_date DESC
      LIMIT 10`,
      params,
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
        item: row.item_name,
        location: row.location_name ?? 'Main Hall',
        reported: row.reported_date,
        priority: row.status === 'OPEN' ? 'High' : row.status === 'IN_PROGRESS' ? 'Medium' : 'Low',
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
