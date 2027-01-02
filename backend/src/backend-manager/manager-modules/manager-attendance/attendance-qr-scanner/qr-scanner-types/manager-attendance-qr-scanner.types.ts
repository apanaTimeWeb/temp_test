// RESPONSIBILITY: Internal TypeScript contracts for manager QR attendance scanner.
// FLOW: controllers -> service -> repositories -> mapper

import type { ManagerQrScanResultDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-domain/manager-attendance-qr-scanner.domain.js';

export interface ManagerQrScannerActorContext {
  readonly actorId?: string;
  readonly branchId?: string;
  readonly roles?: readonly string[];
  readonly actorRole?: string;
}

export interface ManagerQrScannerClock {
  readonly businessDate: string;
  readonly businessTime: string;
  readonly businessMinutes: number;
}

export interface ManagerQrScanDbRow {
  readonly id: string;
  readonly member_id: string;
  readonly member_code: string;
  readonly student_name: string;
  readonly shift_name: string | null;
  readonly shift_start_time: string | null;
  readonly shift_end_time: string | null;
  readonly seat_code: string | null;
  readonly attendance_date: string;
  readonly status: string;
  readonly in_time: string | null;
  readonly out_time: string | null;
}

export interface ManagerQrMemberDbRow {
  readonly id: string;
  readonly branch_id: string;
  readonly member_code: string;
  readonly name: string;
  readonly status: string;
  readonly expiry_date?: string | null;
  readonly phone?: string | null;
  readonly shift_id: string | null;
  readonly additional_shift_ids?: string[] | null;
  readonly seat_id: string | null;
  readonly shift_name: string | null;
  readonly shift_start_time: string | null;
  readonly shift_end_time: string | null;
  readonly seat_code: string | null;
}

export interface ManagerQrRecentListResult {
  readonly items: ManagerQrScanResultDomain[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
}

export interface ManagerQrScanOutcome {
  readonly result: ManagerQrScanResultDomain;
  readonly branchId: string;
}
