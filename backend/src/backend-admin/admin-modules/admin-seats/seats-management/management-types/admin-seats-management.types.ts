// RESPONSIBILITY: Shared SQL row, filter, input, and actor types for admin seats management.
// FLOW: mappers | repositories | services | controllers -> admin-seats-management.types.ts

export interface AdminSeatDbRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly branch_name?: string | null;
  readonly seat_code: string;
  readonly zone_label: string | null;
  readonly shift_id: string | null;
  readonly status: string;
  readonly assigned_to?: string | null;
  readonly maintenance_note: string | null;
  readonly last_maintenance_date: Date | string | null;
  readonly created_at: Date | string;
}

export interface AdminSeatActorContext {
  readonly actorId?: string;
  readonly actorRole?: string;
}

export interface AdminSeatListFilter {
  readonly libraryId: string;
  readonly branchId?: string;
  readonly status?: string;
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
}

export interface AdminSeatCreateInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly seatCode: string;
  readonly zoneLabel: string | null;
  readonly shiftId: string | null;
  readonly status: string;
  readonly maintenanceNote: string | null;
}

export interface AdminSeatUpdatePatch {
  readonly seatCode?: string;
  readonly zoneLabel?: string;
  readonly shiftId?: string;
  readonly status?: string;
  readonly maintenanceNote?: string;
  readonly lastMaintenanceDate?: string;
}

export interface AdminSeatAuditLogInput {
  readonly libraryId: string;
  readonly actorId: string;
  readonly actorRole: string | null;
  readonly operation: string;
  readonly resourceType: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown>;
}

export interface AdminSeatOutboxEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}
