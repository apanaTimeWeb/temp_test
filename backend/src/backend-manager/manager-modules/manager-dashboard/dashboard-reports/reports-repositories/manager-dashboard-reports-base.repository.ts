// RESPONSIBILITY: Parameterized SQL repository aggregating manager dashboard analytics reports.
// FLOW: ManagerDashboardReportsRepository -> ManagerDashboardReportsRepositoryBase -> PostgreSQL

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

/**
 * [Scope: TENANT_DB] manager-dashboard-reports-base.repository implementation.
 */
export abstract class ManagerDashboardReportsRepositoryBase {
  protected resolveDateBounds(
    range: ManagerDashboardReportRange,
    customWindow?: { startDate?: string; endDate?: string },
  ): { startDate: string; endDate: string } {
    const now = new Date();
    const todayIso = now.toISOString().slice(0, 10);
    if (customWindow?.startDate && customWindow?.endDate) {
      return { startDate: customWindow.startDate, endDate: customWindow.endDate };
    }
    switch (range) {
      case 'This Week': {
        const d = new Date(now);
        d.setDate(d.getDate() - 6);
        return { startDate: d.toISOString().slice(0, 10), endDate: todayIso };
      }
      case 'Last 30 Days': {
        const d = new Date(now);
        d.setDate(d.getDate() - 29);
        return { startDate: d.toISOString().slice(0, 10), endDate: todayIso };
      }
      case 'This Month':
      default:
        return { startDate: `${todayIso.slice(0, 7)}-01`, endDate: todayIso };
    }
  }
}
