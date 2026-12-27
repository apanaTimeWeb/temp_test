// RESPONSIBILITY: Internal TypeScript contracts for dashboard overview actor context, filters, and SQL rows.
// FLOW: controllers | services | repositories | mappers -> manager-dashboard-overview.types.ts

export interface ManagerDashboardOverviewActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}

export interface ManagerDashboardOverviewFilters {
  readonly timeRange?: string;
  readonly startDate?: string;
  readonly endDate?: string;
}

export interface OverviewDateRange {
  readonly startDate: string;
  readonly endDate: string;
  readonly businessDate: string;
  readonly timezone?: string;
  readonly currentTimeHHMM?: string;
}

export interface OverviewBusinessContext {
  readonly businessDate: string;
  readonly timezone: string;
  readonly timeHHMM: string;
}

export interface OverviewCurrencyDrawerRow {
  readonly currency: string;
  readonly cash_minor_text: string;
  readonly digital_minor_text: string;
}

export interface OverviewCountsRow {
  readonly total_members: number | string;
  readonly all_members_count?: number | string;
  readonly today_attendance: number | string;
  readonly new_enquiries_today: number | string;
  readonly new_enquiries_unactioned_count?: number | string;
  readonly total_seats: number | string;
  readonly occupied_seats: number | string;
  readonly fees_due_count: number | string;
  readonly payment_promises_count?: number | string;
  readonly renewals_due_count: number | string;
  readonly open_enquiries_count: number | string;
  readonly dropout_risk_count: number | string;
  readonly facility_tickets_count: number | string;
  readonly overstay_count: number | string;
  readonly cash_minor_text: string;
  readonly digital_minor_text: string;
  readonly currency?: string;
  readonly currency_totals?: OverviewCurrencyDrawerRow[];
  readonly settlement_verified: boolean;
}

export interface OverviewSeatMapRow {
  readonly seat_code: string;
  readonly status: string;
  readonly is_expiring: boolean;
}

export interface OverviewRecentAdmissionRow {
  readonly name: string;
  readonly member_code: string | null;
  readonly shift_name: string | null;
  readonly status?: string | null;
}

export interface OverviewRecentEnquiryRow {
  readonly id: string;
  readonly name: string;
  readonly phone: string | null;
  readonly status: string;
}

export interface OverviewShiftRow {
  readonly name: string;
  readonly start_time: string;
  readonly end_time: string;
}

export interface OverviewBirthdayRow {
  readonly id: string;
  readonly name: string;
  readonly smart_id: string | null;
  readonly seat: string | null;
  readonly shift: string | null;
  readonly branch: string | null;
  readonly phone: string | null;
  readonly age: number | null;
}
