// RESPONSIBILITY: Isolated types for admin branch settings, audit logs, and outbox events.
// FLOW: repositories | services | controllers -> admin-settings-branches.types.ts

export interface CreateBranchInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly name: string;
  readonly code: string;
  readonly city: string;
  readonly address: string | null;
  readonly phone: string | null;
  readonly email: string | null;
  readonly managerName: string | null;
  readonly timingLabel: string | null;
  readonly totalCapacity: number;
  readonly lockerCapacity?: number;
  readonly status: 'ACTIVE' | 'INACTIVE';
}

export interface UpsertBranchSettingInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly managerName?: string | null;
  readonly timingLabel?: string | null;
  readonly totalCapacity: number | null;
  readonly lockerCapacity?: number | null;
  readonly status: 'ACTIVE' | 'INACTIVE' | null;
  readonly phone?: string | null;
  readonly email?: string | null;
  readonly address?: string | null;
}

export interface BranchSettingActorContext {
  readonly actorId?: string;
  readonly actorRole?: string;
}

export interface BranchSettingAuditLogInput {
  readonly libraryId: string;
  readonly actorId: string;
  readonly actorRole: string | null;
  readonly operation: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown>;
}

export interface BranchSettingOutboxEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}
