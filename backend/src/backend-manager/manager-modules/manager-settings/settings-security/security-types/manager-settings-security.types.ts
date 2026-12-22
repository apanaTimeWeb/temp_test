// RESPONSIBILITY: Internal actor and event payload types for manager security settings.
// FLOW: controllers | services | repositories | helpers -> manager-settings-security.types.ts

export interface ManagerSecurityActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly sessionId?: string;
  readonly requestId?: string;
}

export interface ManagerSecurityAuditInput {
  readonly actor: ManagerSecurityActorContext;
  readonly libraryId: string;
  readonly operation: string;
  readonly resourceType: string;
  readonly resourceId: string;
  readonly detail: string;
  readonly oldValue: Readonly<Record<string, unknown>>;
  readonly newValue: Readonly<Record<string, unknown>>;
  readonly eventType: string;
  readonly aggregateId: string;
  readonly eventPayload: Readonly<Record<string, unknown>>;
}
