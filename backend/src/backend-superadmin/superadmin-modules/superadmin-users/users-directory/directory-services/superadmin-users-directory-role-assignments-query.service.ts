// RESPONSIBILITY: Authorize the internal projection before reading persisted grant metadata.
// The host must bind a verified permission key; this is not a public API contract.
import { invariant } from '../../../../../core/database/database-policy.ts';
import type { PermissionTransaction } from '../../../../../core/authorization/repositories/core-platform-permission-evidence.repository.ts';
import type { CorePlatformCommandPolicyService } from '../../../../../core/authorization/services/core-platform-command-policy.service.ts';
import type { CoreAuthorizationGrantReadRepository } from '../../../../../core/authorization/repositories/core-authorization-grant-read.repository.ts';
export class SuperadminUsersDirectoryRoleAssignmentsQueryService {
  constructor(private readonly policy: CorePlatformCommandPolicyService, private readonly repository: CoreAuthorizationGrantReadRepository, private readonly permissionKey: string) {}
  async assignments(tx: PermissionTransaction, token: unknown, userId: string, page: number, pageSize: number) {
    const grant = await this.policy.authorize(tx, token, this.permissionKey, false);
    const result = await this.repository.assignments(tx, userId, page, pageSize);
    invariant(tx.queryRunner?.isTransactionActive === true && grant.expiresAtMs > Date.now(), 'AUTH.PLATFORM.SESSION_INVALID');
    return result;
  }
}
