// RESPONSIBILITY: Authorize the internal projection before reading persisted grant metadata.
// FLOW: controller/service callers -> SuperadminUsersDirectoryRoleAssignmentsQueryService -> CorePlatformCommandPolicyService | CoreAuthorizationGrantReadRepository

// The host must bind a verified permission key; this is not a public API contract.

import { invariant } from '@/core/database/database-policy.js';

import type { PermissionTransaction } from '@/core/authorization/repositories/core-platform-permission-evidence.repository.js';
import type { CorePlatformCommandPolicyService } from '@/core/authorization/services/core-platform-command-policy.service.js';
import type { CoreAuthorizationGrantReadRepository } from '@/core/authorization/repositories/core-authorization-grant-read.repository.js';

/**
 * superadmin-users-directory-role-assignments-query.service implementation.
 */
export class SuperadminUsersDirectoryRoleAssignmentsQueryService {
  constructor(private readonly policy: CorePlatformCommandPolicyService, private readonly repository: CoreAuthorizationGrantReadRepository, private readonly permissionKey: string) {}
  /**
   * @description Executes assignments operation.
   * @returns Promise resolving to the operation result.
   */
  async assignments(tx: PermissionTransaction, token: unknown, userId: string, page: number, pageSize: number) {
    const grant = await this.policy.authorize(tx, token, this.permissionKey, false);
    const result = await this.repository.assignments(tx, userId, page, pageSize);
    invariant(tx.queryRunner?.isTransactionActive === true && grant.expiresAtMs > Date.now(), 'AUTH.PLATFORM.SESSION_INVALID');
    return result;
  }
}
