// RESPONSIBILITY: Typed domain exceptions for libraries-profile-configuration (Rule 6 & Rule 64).
// FLOW: SuperadminLibrariesProfileConfigurationAuthorizationService | SuperadminLibrariesProfileConfigurationLibraryProfileQueryService | SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService -> SuperadminLibrariesProfileConfigurationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-constants/superadmin-libraries-profile-configuration-constants.js';

export class SuperadminLibrariesProfileConfigurationException extends HttpException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(errorCode: string, message: string, status: HttpStatus, messageKey?: string) {
    const resolvedKey = messageKey ?? `errors.${errorCode.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
    super({ errorCode, messageKey: resolvedKey, message, statusCode: status }, status);
    this.errorCode = errorCode;
    this.messageKey = resolvedKey;
  }
}

export class LibraryProfileNotFoundException extends SuperadminLibrariesProfileConfigurationException {
  constructor(profileId: string) {
    super(
      SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS.ERROR_CODES.NOT_FOUND,
      `Profile configuration ${profileId} was not found.`,
      HttpStatus.NOT_FOUND,
      'errors.profile_configuration_not_found',
    );
  }
}
