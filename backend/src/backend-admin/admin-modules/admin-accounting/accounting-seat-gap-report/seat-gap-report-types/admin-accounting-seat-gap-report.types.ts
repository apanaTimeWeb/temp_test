// RESPONSIBILITY: Isolated SQL row interfaces for accounting-seat-gap-report (Rule 4).
// FLOW: repository | mapper -> admin-accounting-seat-gap-report.types.ts

export interface SeatGapSqlRow {
  readonly seat_id: string;
  readonly seat_code: string;
  readonly branch_id: string;
  readonly branch_name: string | null;
  readonly shift_id: string | null;
  readonly shift_name: string | null;
  readonly floor_label: string | null;
  readonly last_occupied_date: string | null;
  readonly gap_days: number;
  readonly monthly_price_minor: string | null;
  readonly seat_status: string;
  readonly currency?: string | null;
  readonly total_count?: number | string | null;
}

export interface SeatGapCurrencySummarySqlRow {
  readonly currency: string | null;
  readonly total_gap_seats: number | string;
  readonly vacant_seats: number | string;
  readonly maintenance_seats: number | string;
  readonly total_revenue_loss_minor: string | number;
}
