// RESPONSIBILITY: Actor authorization guard helpers for libraries-profile-configuration (Rule 83).
// FLOW: Services -> superadmin-libraries-profile-configuration-authorization.service.ts -> fail-closed actor check.

import { Injectable, HttpStatus } from '@nestjs/common';
import type { StandalonePlatformActorContext } from '../contracts/core-contracts.stub.ts';
import { SuperadminLibrariesProfileConfigurationException } from '../profile-configuration-exceptions/superadmin-libraries-profile-configuration-exceptions.ts';
import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS } from '../profile-configuration-constants/superadmin-libraries-profile-configuration-constants.ts';

@Injectable()
export class SuperadminLibrariesProfileConfigurationAuthorizationService {
  assertAuthorized(context: StandalonePlatformActorContext, nowMs: number = Date.now()): void {
    if (!context || !context.actorId || !context.sessionId) {
      throw new SuperadminLibrariesProfileConfigurationException(
        SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS.ERROR_CODES.UNAUTHORIZED,
        'Superadmin actor context is missing.',
        HttpStatus.UNAUTHORIZED,
      );
    }
    if (context.expiresAtMs <= nowMs) {
      throw new SuperadminLibrariesProfileConfigurationException(
        SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS.ERROR_CODES.FORBIDDEN,
        'Superadmin session has expired.',
        HttpStatus.FORBIDDEN,
      );
    }
  }
}
