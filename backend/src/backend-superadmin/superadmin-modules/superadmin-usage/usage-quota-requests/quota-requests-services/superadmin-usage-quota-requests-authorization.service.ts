// RESPONSIBILITY: Application service for usage-quota-requests (authorization): orchestrates domain rules; owns no SQL (Rule 7).
// FLOW: SuperadminUsageQuotaRequestsQuotaRequestApproveService | SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService | SuperadminUsageQuotaRequestsQuotaRequestListQueryService | SuperadminUsageQuotaRequestsQuotaRequestRejectService -> SuperadminUsageQuotaRequestsAuthorizationService -> domain rules only

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminUsageQuotaRequestsForbiddenException } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-exceptions/superadmin-usage-quota-requests-exceptions.js';

import type { QuotaRequestsActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-types/superadmin-usage-quota-requests-types.js';

/**
 * superadmin-usage-quota-requests-authorization.service implementation.
 */
@Injectable()
export class SuperadminUsageQuotaRequestsAuthorizationService {
  /**
   * @description Executes assertAuthorized operation.
   * @returns Operation result.
   */
  assertAuthorized(actor: QuotaRequestsActorContext, requiredPermission: string): void {
    if (!actor || typeof actor.actorId !== 'string' || actor.actorId.trim().length === 0) {
      throw new SuperadminUsageQuotaRequestsForbiddenException('USAGE.QUOTA_REQUESTS.ACTOR_MISSING');
    }
    assertSuperadminActor(actor, undefined, 'USAGE.QUOTA_REQUESTS.ROLE_DENIED');
    if (!Array.isArray(actor.permissions) || !actor.permissions.includes(requiredPermission)) {
      throw new SuperadminUsageQuotaRequestsForbiddenException(
        `USAGE.QUOTA_REQUESTS.PERMISSION_DENIED:${requiredPermission}`,
      );
    }
  }
}
