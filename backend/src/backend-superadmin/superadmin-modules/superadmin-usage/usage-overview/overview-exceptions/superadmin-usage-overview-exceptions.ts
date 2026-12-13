// RESPONSIBILITY: Typed exception classes and error codes for usage-overview.
// FLOW: SuperadminUsageOverviewAuthorizationService | SuperadminUsageOverviewLibraryUsageDetailQueryService | SuperadminUsageOverviewUsageListQueryService -> SuperadminUsageOverviewForbiddenException -> HTTP error mapping

import { BadRequestException, ForbiddenException, InternalServerErrorException, NotFoundException } from '@nestjs/common';

export class SuperadminUsageOverviewForbiddenException extends ForbiddenException {
  constructor(message = 'USAGE.OVERVIEW.FORBIDDEN') {
    super(message);
  }
}

export class SuperadminUsageOverviewNotFoundException extends NotFoundException {
  constructor(libraryId: string) {
    super(`USAGE.OVERVIEW.NOT_FOUND:${libraryId}`);
  }
}

export class SuperadminUsageOverviewValidationException extends BadRequestException {
  constructor(message = 'USAGE.OVERVIEW.VALIDATION_FAILED') {
    super(message);
  }
}

export class SuperadminUsageOverviewInternalException extends InternalServerErrorException {
  constructor(message = 'USAGE.OVERVIEW.INTERNAL_ERROR') {
    super(message);
  }
}
