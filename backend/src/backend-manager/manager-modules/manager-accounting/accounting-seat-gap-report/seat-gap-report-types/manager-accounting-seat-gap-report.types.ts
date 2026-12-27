// RESPONSIBILITY: Isolated type contracts for manager seat gap revenue report (Rule 4).
// FLOW: repositories | services | controllers -> manager-accounting-seat-gap-report.types.ts

import type { ManagerSeatGapReportRowDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-domain/manager-accounting-seat-gap-report.domain.js';

export interface SeatGapSqlRow {
  readonly seat_id: string;
  readonly seat_code: string;
  readonly branch_id: string;
  readonly shift_id: string | null;
  readonly shift_name: string | null;
  readonly timing: string | null;
  readonly floor_label: string | null;
  readonly last_occupied_date: string;
  readonly gap_days: number;
  readonly monthly_rate_minor: string;
  readonly seat_status: string;
  readonly currency: string;
  readonly total_count?: number;
}

export interface ManagerSeatGapLeadItem {
  readonly id: string;
  readonly name: string;
  readonly phone: string;
  readonly preferredShift: string | null;
  readonly status: string;
  readonly enquiryDate: string | null;
  readonly createdAt: string;
}

export interface ManagerSeatGapListResult<T> {
  readonly items: T[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
}

export type ManagerSeatGapReportListResult = ManagerSeatGapListResult<ManagerSeatGapReportRowDomain>;
export type ManagerSeatGapLeadListResult = ManagerSeatGapListResult<ManagerSeatGapLeadItem>;

export interface ManagerSeatGapActorContext {
  readonly actorId?: string;
  readonly actorRole?: string;
  readonly branchId?: string;
  readonly roles?: readonly string[];
}

export interface ManagerSeatGapExportResult {
  readonly filename: string;
  readonly csv: string;
  readonly count: number;
  readonly totalMatching?: number;
  readonly truncated?: boolean;
}

export interface ManagerSeatGapStatusUpdateOutcome {
  readonly id: string;
  readonly branchId: string;
  readonly resourceType: 'admin_shifts' | 'admin_seats';
  readonly previousStatus: string;
  readonly status: 'vacant' | 'maintenance';
}
