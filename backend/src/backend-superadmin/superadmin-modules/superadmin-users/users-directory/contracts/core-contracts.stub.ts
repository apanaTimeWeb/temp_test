import type { UsersDirectoryActorContext } from '../directory-types/superadmin-users-directory-types.ts';

export interface UsersDirectoryAuditPort {
  record(entry: {
    actor: UsersDirectoryActorContext;
    operation: string;
    resourceId: string;
    payload: Record<string, unknown>;
  }): Promise<void>;
}

export function createUsersDirectoryCoreStubs() {
  const auditLog: Array<{ operation: string; resourceId: string }> = [];
  return {
    auditLog,
    audit: {
      async record(entry: {
        actor: UsersDirectoryActorContext;
        operation: string;
        resourceId: string;
        payload: Record<string, unknown>;
      }) {
        auditLog.push({ operation: entry.operation, resourceId: entry.resourceId });
      },
    } satisfies UsersDirectoryAuditPort,
  };
}
