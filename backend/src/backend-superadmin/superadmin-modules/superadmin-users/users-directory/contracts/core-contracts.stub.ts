// RESPONSIBILITY: Ambient host-contract stubs for offline compilation/tests of users-directory (Rule 0A.2 item 7).
// FLOW: users-directory tests/harness -> core-contracts.stub.ts -> in-memory idempotency/audit/outbox ports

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
