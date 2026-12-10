// RESPONSIBILITY: Superadmin module artifact for core-contracts.stub.ts.
import type { UsersDirectoryActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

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
