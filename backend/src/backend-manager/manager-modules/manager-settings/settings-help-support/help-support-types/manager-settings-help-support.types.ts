// RESPONSIBILITY: Internal actor context types for manager help & support.
// FLOW: controllers | services | repositories | helpers -> manager-settings-help-support.types.ts

export interface ManagerHelpSupportActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}
