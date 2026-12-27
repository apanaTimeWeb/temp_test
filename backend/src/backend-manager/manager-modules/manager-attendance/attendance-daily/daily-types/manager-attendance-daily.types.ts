// RESPONSIBILITY: Internal TypeScript contracts for manager daily attendance service, repositories, and controllers.
// FLOW: controllers -> services -> repositories -> mappers

import type { ManagerAttendanceDailyRecordDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-domain/manager-attendance-daily.domain.js';
import type { ManagerAttendanceQueryStatusInput } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-constants/manager-attendance-daily.constants.js';

export interface ManagerAttendanceDailyActorContext {
  readonly actorId?: string;
  readonly branchId?: string;
  readonly roles?: readonly string[];
  readonly actorRole?: string;
}

export interface ManagerAttendanceDailyDbRow {
  readonly id: string;
  readonly branch_id: string;
  readonly member_id: string;
  readonly member_code: string;
  readonly student_name: string;
  readonly shift_name: string | null;
  readonly shift_end: string | null;
  readonly seat_code: string | null;
  readonly attendance_date: string;
  readonly status: string;
  readonly in_time: string | null;
  readonly out_time: string | null;
  readonly check_in_method: string | null;
  readonly is_overstay: boolean;
  readonly overstay_minutes: number;
  readonly excused: boolean;
  readonly leave_reason: string | null;
  readonly phone: string | null;
  readonly consecutive_absent_days: number;
  readonly turnover_verified_at?: string | null;
}

export interface ManagerAttendanceDailyListFilters {
  readonly branchId?: string;
  readonly date: string;
  readonly shiftId?: string;
  readonly status?: ManagerAttendanceQueryStatusInput;
  readonly page?: number;
  readonly limit?: number;
}

export interface ManagerAttendanceDailyListResult {
  readonly items: ManagerAttendanceDailyRecordDomain[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
}

export interface ManagerAttendanceDailyExportResult {
  readonly filename: string;
  readonly csv: string;
  readonly count: number;
  readonly totalMatching?: number;
  readonly truncated?: boolean;
}

export interface ManagerAttendanceDailyBusinessClock {
  readonly businessDate: string;
  readonly businessTime: string;
}

export interface ManagerAttendanceDailyMarkOutcome {
  readonly record: ManagerAttendanceDailyRecordDomain;
  readonly previousStatus: string | null;
}
