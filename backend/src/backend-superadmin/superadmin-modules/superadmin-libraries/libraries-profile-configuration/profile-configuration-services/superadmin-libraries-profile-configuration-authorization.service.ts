// RESPONSIBILITY: Actor authorization guard helpers for libraries-profile-configuration (Rule 83).
// FLOW: SuperadminLibrariesProfileConfigurationLibraryProfileQueryService | SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService -> SuperadminLibrariesProfileConfigurationAuthorizationService -> domain rules only

import { Injectable, HttpStatus } from '@nestjs/common';

import { SuperadminLibrariesProfileConfigurationException } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-exceptions/superadmin-libraries-profile-configuration-exceptions.js';
import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-constants/superadmin-libraries-profile-configuration-constants.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/contracts/core-contracts.stub.js';

/**
 * superadmin-libraries-profile-configuration-authorization.service implementation.
 */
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
