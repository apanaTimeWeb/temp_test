// RESPONSIBILITY: Actor authorization guard helpers for branches-overview (Rule 83).
// FLOW: SuperadminBranchesOverviewBranchCloseService | SuperadminBranchesOverviewBranchCreateService | SuperadminBranchesOverviewBranchDirectoryQueryService | SuperadminBranchesOverviewManagerTransferService -> SuperadminBranchesOverviewAuthorizationService -> domain rules only

import { Injectable, HttpStatus } from '@nestjs/common';

import { SuperadminBranchesOverviewException } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-exceptions/superadmin-branches-overview-exceptions.js';
import { SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-constants/superadmin-branches-overview-constants.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/contracts/core-contracts.stub.js';

/**
 * superadmin-branches-overview-authorization.service implementation.
 */
@Injectable()
export class SuperadminBranchesOverviewAuthorizationService {
  assertAuthorized(context: StandalonePlatformActorContext, nowMs: number = Date.now()): void {
    if (!context || !context.actorId || !context.sessionId) {
      throw new SuperadminBranchesOverviewException(
        SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.ERROR_CODES.UNAUTHORIZED,
        'Superadmin actor context is missing.',
        HttpStatus.UNAUTHORIZED,
      );
    }
    if (context.expiresAtMs <= nowMs) {
      throw new SuperadminBranchesOverviewException(
        SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS.ERROR_CODES.FORBIDDEN,
        'Superadmin session has expired.',
        HttpStatus.FORBIDDEN,
      );
    }
  }
}
