// RESPONSIBILITY: Actor authorization guard helpers for libraries-overview (Rule 83).
// FLOW: controller/service callers -> SuperadminLibrariesOverviewAuthorizationService -> domain rules only

import { Injectable, HttpStatus } from '@nestjs/common';

import { SuperadminLibrariesOverviewException } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-exceptions/superadmin-libraries-overview-exceptions.js';
import { SUPERADMIN_LIBRARIES_OVERVIEW_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-constants/superadmin-libraries-overview-constants.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/contracts/core-contracts.stub.js';

/**
 * superadmin-libraries-overview-authorization.service implementation.
 */
@Injectable()
export class SuperadminLibrariesOverviewAuthorizationService {
  assertAuthorized(context: StandalonePlatformActorContext, nowMs: number = Date.now()): void {
    if (!context || !context.actorId || !context.sessionId) {
      throw new SuperadminLibrariesOverviewException(
        SUPERADMIN_LIBRARIES_OVERVIEW_CONSTANTS.ERROR_CODES.UNAUTHORIZED,
        'Superadmin actor context is missing.',
        HttpStatus.UNAUTHORIZED,
      );
    }
    if (context.expiresAtMs <= nowMs) {
      throw new SuperadminLibrariesOverviewException(
        SUPERADMIN_LIBRARIES_OVERVIEW_CONSTANTS.ERROR_CODES.FORBIDDEN,
        'Superadmin session has expired.',
        HttpStatus.FORBIDDEN,
      );
    }
  }
}
