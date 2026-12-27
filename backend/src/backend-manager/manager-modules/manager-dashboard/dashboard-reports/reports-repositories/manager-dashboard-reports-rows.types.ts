// RESPONSIBILITY: SQL row interfaces for manager dashboard reports.
// FLOW: ManagerDashboardReportsRepository -> manager-dashboard-reports-rows.types.ts

export interface SummaryCountsRow {
  total_students: number | string;
  avg_attendance_pct: number | string;
  new_admissions: number | string;
  open_enquiries: number | string;
}

export interface ShiftOccupancyRow {
  shift_id?: string;
  shift_name: string;
  start_time: string;
  end_time: string;
  capacity: number | string;
  monthly_price_minor: string;
  currency?: string;
  students_count: number | string;
  total_members_count?: number | string;
  paid_students: number | string;
  actual_collected_minor?: string;
  active_collected_minor?: string;
}

export interface GrowthRow {
  period_label: string;
  joined: number | string;
  exited: number | string;
}

export interface AttendanceTrendRow {
  day_label: string;
  avg_pct: number | string;
}

export interface AbsenteeRow {
  id?: string;
  name: string;
  member_code: string | null;
  shift_name: string | null;
  consecutive_absent_days: number | string;
  last_present: string | null;
}

export interface ComplaintCategoryRow {
  status?: string;
  category?: string;
  total: number | string;
}

export interface ConversionRow {
  month_label: string;
  new_enq: number | string;
  converted: number | string;
}

export interface LockerSummaryRow {
  total: number | string;
  occupied: number | string;
}

export interface MaintenanceRow {
  id?: string;
  item_name: string;
  location_name: string | null;
  reported_date: string | null;
  status: string;
}
