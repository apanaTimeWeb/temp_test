// RESPONSIBILITY: Domain contracts for manager QR attendance scan results and recent logs.
export interface ManagerQrScanResultDomain {
  id: string;
  memberId: string;
  smartId: string;
  studentName: string;
  shift: string;
  seat: string;
  attendanceDate: string;
  action: 'CHECK_IN' | 'CHECK_OUT';
  status: string;
  inTime: string | null;
  outTime: string | null;
}
