// RESPONSIBILITY: Pure TypeScript contracts for superadmin-navigation/navigation-shell.
export interface NavigationShellAuditMeta {
  readonly requestId: string;
  readonly roleId: string;
  readonly ipAddress: string;
}

export interface NavigationShellActorContext {
  readonly actorId: string;
  readonly sessionId: string;
  readonly roleId: string;
  readonly requestId: string;
  readonly ipAddress: string;
}
