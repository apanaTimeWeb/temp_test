// RESPONSIBILITY: Isolated DB row types for shifts gap analytics.
// FLOW: read repository | mapper -> admin-shifts-gap.types.ts

export interface AdminShiftsGapDbRow {
  readonly shift_id: string;
  readonly branch_id: string;
  readonly branch_name?: string | null;
  readonly shift_name: string;
  readonly start_time: string;
  readonly end_time: string;
  readonly capacity: number | string;
  readonly monthly_price_minor?: string | number | null;
  readonly currency?: string | null;
  readonly occupied_seats: number | string;
}
