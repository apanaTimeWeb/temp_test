// RESPONSIBILITY: SQL row interfaces extracted for Rule 75 compliance.
// FLOW: ManagerMembersNewAdmissionRepository -> manager-members-new-admission-rows.types.ts

export interface PlanLookupRow {
  id: string;
  price_minor: string;
  duration_days: number;
  currency: string;
  shift_rates_minor?: Record<string, number> | null;
  applicable_shift_ids?: string[] | null;
  shift_selection_mode?: string | null;
  compare_price_minor?: string | null;
}

export interface SeatLookupRow {
  id: string;
  status: string;
  seat_code?: string | null;
  zone_label?: string | null;
}

export interface LockerLookupRow {
  id: string;
  status: string;
  monthly_rent_minor?: string | null;
}

export interface InsertedMemberRow {
  id: string;
  member_code: string;
  name: string;
  phone: string;
  email: string | null;
  branch_id: string;
  shift_id: string | null;
  seat_id: string | null;
  locker_id: string | null;
  plan_id: string | null;
  status: string;
  fee_status: string;
  join_date: string;
  expiry_date: string | null;
  total_paid_minor: string;
  due_fee_minor: string;
  currency: string;
}

