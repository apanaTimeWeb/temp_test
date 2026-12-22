// RESPONSIBILITY: Isolated types for admin shifts management actor, inputs, audit logs, and outbox events.
// FLOW: controllers | service | repositories -> admin-shifts-management.types.ts

export interface AdminShiftsManagementActor {
  readonly actorId?: string;
  readonly actorRole?: string;
}

export interface CreateShiftInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly name: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly monthlyFeeMinor: number;
  readonly currency: string;
  readonly capacity: number;
}

export interface UpdateShiftPatchInput {
  readonly name?: string;
  readonly startTime?: string;
  readonly endTime?: string;
  readonly monthlyFeeMinor?: number;
  readonly capacity?: number;
  readonly status?: 'ACTIVE' | 'INACTIVE';
}

export interface AdminShiftsManagementAuditInput {
  readonly libraryId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly reason: string;
  readonly oldValue?: Record<string, unknown> | null;
  readonly newValue?: Record<string, unknown> | null;
}

export interface AdminShiftsManagementOutboxInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}
