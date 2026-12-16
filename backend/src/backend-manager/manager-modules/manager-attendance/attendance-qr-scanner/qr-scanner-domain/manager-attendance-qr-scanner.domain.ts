// RESPONSIBILITY: Domain contracts for manager QR attendance scan results and recent logs.
// FLOW: ManagerAttendanceQrScannerCommandController | ManagerAttendanceQrScannerQueryController | ManagerAttendanceQrScannerRepository | ManagerAttendanceQrScannerRepositoryBase | +1 more -> manager-attendance-qr-scanner.domain.ts

export interface ManagerQrScanResultDomain {
  id: string;
  memberId: string;
  smartId: string;
  studentName: string;
  shift: string;
  shiftWindow?: string | null;
  seat: string;
  attendanceDate: string;
  action: 'CHECK_IN' | 'CHECK_OUT';
  status: string;
  inTime: string | null;
  outTime: string | null;
  overrideApplied?: boolean;
}
