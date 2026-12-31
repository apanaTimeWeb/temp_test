// RESPONSIBILITY: Internal actor, SQL row, and outbox event types for manager seats matrix.
// FLOW: controllers | services | repositories | helpers -> manager-seats-matrix.types.ts

export interface ManagerSeatsMatrixActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}

export interface ManagerSeatsMatrixOutboxEventItem {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Readonly<Record<string, unknown>>;
}

export interface SeatMatrixRow {
  readonly uuid: string;
  readonly seat_code: string;
  readonly status: string;
  readonly zone_label: string | null;
  readonly socket_available?: boolean | null;
  readonly maintenance_note?: string | null;
  readonly student_name: string | null;
  readonly student_gender: string | null;
  readonly smart_id: string | null;
  readonly shift_id?: string | null;
  readonly shift_name: string | null;
  readonly additional_shift_ids?: string[] | string | null;
  readonly expiry_date: string | null;
  readonly is_expiring: boolean;
}

export interface AllocationRow {
  readonly id: string;
  readonly student_name: string;
  readonly smart_id: string | null;
  readonly seat_no: string;
  readonly shift_name: string;
  readonly locker_no: string | null;
  readonly valid_from: string;
  readonly valid_till: string | null;
  readonly days_left: number;
  readonly member_status: string;
}

export interface SeatMatrixCandidateRow {
  readonly id: string;
  readonly name: string;
  readonly smartId: string;
  readonly phone: string;
  readonly gender: string;
  readonly exam: string;
  readonly preferredShift: string;
}

export interface SeatMatrixShiftRow {
  readonly id: string;
  readonly name: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly capacity: number;
  readonly capacityIsAuto?: boolean;
  readonly active: boolean;
}

export interface SeatMatrixHistoryItem {
  readonly id: string;
  readonly studentName: string;
  readonly smartId: string;
  readonly shiftName: string;
  readonly occupiedFrom: string;
  readonly occupiedTill: string | null;
  readonly durationDays: number;
  readonly reason: string;
  readonly status: string;
}
