// RESPONSIBILITY: Internal TypeScript contracts for manager monthly attendance history.
// FLOW: controller -> service -> repository -> mapper

import type { ManagerStudentMonthlyAttendanceDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-domain/manager-attendance-monthly-history.domain.js';

export interface ManagerMonthlyHistoryActorContext {
  readonly actorId?: string;
  readonly branchId?: string;
  readonly roles?: readonly string[];
  readonly actorRole?: string;
}

export interface ManagerMonthlyHistoryMemberRow {
  readonly id: string;
  readonly name: string;
  readonly member_code: string;
  readonly shift_name: string | null;
  readonly seat_code: string | null;
  readonly join_date?: string | null;
  readonly member_status?: string | null;
}

export interface ManagerMonthlyHistoryLogRow {
  readonly member_id: string;
  readonly attendance_date: string;
  readonly status: string;
  readonly in_time: string | null;
  readonly out_time: string | null;
  readonly check_in_method: string | null;
}

export interface ManagerMonthlyHistoryFilters {
  readonly branchId?: string;
  readonly memberId?: string;
  readonly smartId?: string;
  readonly month: string;
  readonly startDate?: string;
  readonly endDate?: string;
  readonly businessDate?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface ManagerMonthlyHistoryListResult {
  readonly items: ManagerStudentMonthlyAttendanceDomain[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
}

export interface ManagerMonthlyHistoryExportResult {
  readonly filename: string;
  readonly csv: string;
  readonly count: number;
  readonly totalMatching?: number;
  readonly truncated?: boolean;
}
