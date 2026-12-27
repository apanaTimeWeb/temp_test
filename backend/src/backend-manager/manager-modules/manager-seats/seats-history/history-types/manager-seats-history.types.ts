// RESPONSIBILITY: Internal TypeScript contracts for seats history actor scope, filters, and SQL rows.
// FLOW: controller | service | repository | mapper -> manager-seats-history.types.ts

import type { ManagerSeatHistoryStatusValue } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-constants/manager-seats-history.constants.js';

export interface ManagerSeatsHistoryActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}

export interface ManagerSeatsHistoryFilters {
  readonly branchId?: string;
  readonly seatId?: string;
  readonly memberId?: string;
  readonly status?: ManagerSeatHistoryStatusValue;
  readonly search?: string;
  readonly reason?: string;
  readonly dateFrom?: string;
  readonly dateTo?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface ManagerSeatHistorySqlRow {
  readonly id: string;
  readonly seat_code: string | null;
  readonly member_id: string;
  readonly member_name: string | null;
  readonly member_code: string | null;
  readonly shift_name: string | null;
  readonly occupied_from: string;
  readonly occupied_till: string | null;
  readonly duration_days: number | null;
  readonly reason: string;
  readonly status: string;
  readonly member_deleted?: boolean | null;
  readonly member_transferred?: boolean | null;
}
