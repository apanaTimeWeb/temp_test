/** Module-local component props and UI/state types for attendance_absentee_report. */
import type { ManagerAttendanceAbsenteeReportSearchParams } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/types/ManagerAttendanceAbsenteeReportMainTypes';
import type { ReactNode } from 'react';

export interface ManagerAttendanceAbsenteeReportAbsenteeColumnLabels {
  student: string;
  smartId: string;
  shift: string;
  daysAbsent: string;
  days: string;
  lastSeen: string;
  parentContact: string;
  actions: string;
  samplePreviouslyNotified: string;
  excusedLeave: string;
  approved: string;
  whatsappButton: string;
  viewProfileAria: (name: string) => string;
  emailParentAria: (name: string) => string;
  whatsappAria: (name: string) => string;
  locale: string;
}

export interface NativeCellParams<T = object> {
  data?: T;
  value?: string | number | boolean | null;
}

export interface NativeColumn<T = object> {
  field?: string;
  headerName?: string;
  sortable?: boolean;
  cellClass?: string | ((params: NativeCellParams<T>) => string);
  cellRenderer?: (params: NativeCellParams<T>) => ReactNode;
  valueFormatter?: (params: NativeCellParams<T>) => ReactNode;
  [key: string]: unknown;
}

export interface ManagerAttendanceAbsenteeReportNativeTableProps<T extends object> {
  rows: T[];
  columns: NativeColumn<T>[];
  getRowKey: (row: T) => string;
  renderMobileCard?: (row: T) => ReactNode;
  labels?: {
    previous: string;
    next: string;
    rowsPerPage?: string;
    pageOf?: (current: number, total: number) => string;
    range?: (start: number, end: number, total: number) => string;
    sortAria?: (label: string, direction: string) => string;
  };
}

export type ManagerAttendanceAbsenteeReportPageProps = {
  searchParams?: Promise<ManagerAttendanceAbsenteeReportSearchParams>;
};

export type ManagerAttendanceAbsenteeReportSortDirection = 'asc' | 'desc';

export type ManagerAbsenteeTimeHorizon = 'all' | 'today' | 'this_week' | 'this_month' | 'custom';

export type ManagerAttendanceAbsenteeReportSampleAbsentee = {
  id: string;
  branchId?: string;
  name: string;
  initials: string;
  smartId: string;
  shift: string;
  daysAbsent: number;
  lastSeen: string;
  parentPhone: string;
  parentEmail: string;
  notified: boolean;
  excused?: boolean;
  leaveReason?: string;
  leaveDuration?: string;
  expectedReturnDate?: string;
};

export interface ManagerAttendanceAbsenteeReportTenantScope {
  tenantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export interface ManagerAttendanceAbsenteeReportQueryParams {
  branchId?: string;
  minDays?: number;
  shift?: string;
  alertStatus?: 'all' | 'pending' | 'notified';
  leaveStatus?: 'all' | 'unexcused_risk' | 'on_leave';
  timeHorizon?: ManagerAbsenteeTimeHorizon;
  fromDate?: string;
  toDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}
