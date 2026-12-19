/** Module-local component props and UI/state types extracted from component files. */
import type { ManagerAttendanceQrScannerSearchParams } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/types/ManagerAttendanceQrScannerMainTypes';

export type ManagerAttendanceQrScannerPageProps = {
  searchParams?: Promise<ManagerAttendanceQrScannerSearchParams>;
};

export interface ManagerAttendanceQrScannerTenantScope {
  tenantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export type ManagerAttendanceQrScanAction = 'AUTO' | 'CHECK_IN' | 'CHECK_OUT';

export interface ManagerAttendanceQrScanPayload {
  smartId?: string;
  memberId?: string;
  branchId?: string;
  action?: ManagerAttendanceQrScanAction;
  overrideEarly?: boolean;
}

export interface ManagerAttendanceQrRecentQueryParams {
  branchId?: string;
  page?: number;
  limit?: number;
}

export interface EarlyEntryWarningData {
  studentName: string;
  smartId: string;
  shiftName: string;
  shiftWindow: string;
  currentTimeStr: string;
  hoursEarly: number;
}

export interface QrRecentScanLog {
  id?: string;
  studentName: string;
  smartId: string;
  seat: string;
  shift: string;
  action: 'CHECK_IN' | 'CHECK_OUT';
  time: string;
  overrideApplied: boolean;
}

export type ManagerAttendanceQrScannerErrorKey =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'RECENT_LOAD_FAILED'
  | 'SCAN_FAILED';
