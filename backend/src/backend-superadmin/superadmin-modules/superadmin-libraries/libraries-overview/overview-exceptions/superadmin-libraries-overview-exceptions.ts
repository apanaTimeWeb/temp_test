// RESPONSIBILITY: Typed domain exceptions for libraries-overview (Rule 6 & Rule 64).
// FLOW: SuperadminLibrariesOverviewAuthorizationService -> SuperadminLibrariesOverviewException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { SUPERADMIN_LIBRARIES_OVERVIEW_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-constants/superadmin-libraries-overview-constants.js';

/**
 * Base typed exception carrying a stable `DOMAIN.ENTITY.REASON` errorCode.
 */
export class SuperadminLibrariesOverviewException extends HttpException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(errorCode: string, message: string, status: HttpStatus, messageKey?: string) {
    const resolvedKey = messageKey ?? `errors.${errorCode.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
    super({ errorCode, messageKey: resolvedKey, message, statusCode: status }, status);
    this.errorCode = errorCode;
    this.messageKey = resolvedKey;
  }
}

/**
 * Thrown when a requested library tenant does not exist or is soft-deleted.
 */
export class LibraryNotFoundException extends SuperadminLibrariesOverviewException {
  constructor(libraryId: string) {
    super(
      SUPERADMIN_LIBRARIES_OVERVIEW_CONSTANTS.ERROR_CODES.NOT_FOUND,
      `Library ${libraryId} was not found.`,
      HttpStatus.NOT_FOUND,
      'errors.library_not_found',
    );
  }
}
