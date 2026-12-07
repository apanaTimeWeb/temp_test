// RESPONSIBILITY: Actor authorization guard helpers for libraries-overview (Rule 83).
// FLOW: Services -> superadmin-libraries-overview-authorization.service.ts -> fail-closed actor check.

import { Injectable, HttpStatus } from '@nestjs/common';
import type { StandalonePlatformActorContext } from '../contracts/core-contracts.stub.ts';
import { SuperadminLibrariesOverviewException } from '../overview-exceptions/superadmin-libraries-overview-exceptions.ts';
import { SUPERADMIN_LIBRARIES_OVERVIEW_CONSTANTS } from '../overview-constants/superadmin-libraries-overview-constants.ts';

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
