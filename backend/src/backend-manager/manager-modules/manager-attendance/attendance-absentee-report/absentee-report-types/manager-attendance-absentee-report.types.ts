// RESPONSIBILITY: Internal TypeScript contracts for manager absentee report service, repositories, and controllers.
// FLOW: controllers -> services -> repositories -> mappers

import type { ManagerAbsenteeReportRowDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-domain/manager-attendance-absentee-report.domain.js';

export interface ManagerAbsenteeActorContext {
  readonly actorId?: string;
  readonly branchId?: string;
  readonly roles?: readonly string[];
  readonly actorRole?: string;
}

export interface ManagerAbsenteeDbRow {
  readonly member_id: string;
  readonly branch_id: string;
  readonly name: string;
  readonly member_code: string;
  readonly shift_name: string | null;
  readonly consecutive_absent_days: number;
  readonly last_seen: string | null;
  readonly parent_phone: string | null;
  readonly parent_email: string | null;
  readonly parent_notified: boolean;
  readonly excused: boolean;
  readonly leave_reason: string | null;
  readonly leave_duration: string | null;
}

export interface ManagerAbsenteeListFilters {
  readonly branchId?: string;
  readonly minDays?: number;
  readonly shift?: string;
  readonly alertStatus?: 'all' | 'pending' | 'notified';
  readonly leaveStatus?: 'all' | 'unexcused_risk' | 'on_leave';
  readonly timeHorizon?: 'all' | 'today' | 'this_week' | 'this_month' | 'custom';
  readonly fromDate?: string;
  readonly toDate?: string;
  readonly search?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface ManagerAbsenteeListResult {
  readonly items: ManagerAbsenteeReportRowDomain[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
}

export interface ManagerAbsenteeExportResult {
  readonly filename: string;
  readonly csv: string;
  readonly count: number;
}
