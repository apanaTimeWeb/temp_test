// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-integrations-overview.
// FLOW: services/repositories -> superadmin-integrations-overview-exceptions.ts -> NestJS global exception filter

import { ForbiddenException, InternalServerErrorException } from '@nestjs/common';

export class SuperadminIntegrationsOverviewForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'INTEGRATIONS.OVERVIEW.FORBIDDEN',
    message = 'Insufficient integrations overview permissions.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminIntegrationsOverviewInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'INTEGRATIONS.OVERVIEW.INTERNAL_ERROR',
    message = 'Integrations overview persistence query failed.',
  ) {
    super({ errorCode, message });
  }
}
