// RESPONSIBILITY: SQL row interfaces extracted for Rule 75 compliance.
// FLOW: ManagerDashboardReportsRepository -> manager-dashboard-reports-rows.types.ts

export interface SummaryCountsRow {
  total_students: number;
  avg_attendance_pct: number;
  new_admissions: number;
  open_enquiries: number;
}

export interface ShiftOccupancyRow {
  shift_name: string;
  start_time: string;
  end_time: string;
  capacity: number;
  monthly_price_minor: string;
  students_count: number;
  paid_students: number;
}

export interface GrowthRow {
  period_label: string;
  joined: number;
  exited: number;
}

export interface AttendanceTrendRow {
  day_label: string;
  avg_pct: number;
}

export interface AbsenteeRow {
  name: string;
  member_code: string;
  shift_name: string | null;
  consecutive_absent_days: number;
  last_present: string | null;
}

export interface ComplaintCategoryRow {
  category: string;
  total: number;
}

export interface ConversionRow {
  month_label: string;
  new_enq: number;
  converted: number;
}

export interface LockerSummaryRow {
  total: number;
  occupied: number;
}

export interface MaintenanceRow {
  item_name: string;
  location_name: string | null;
  reported_date: string;
  status: string;
}

