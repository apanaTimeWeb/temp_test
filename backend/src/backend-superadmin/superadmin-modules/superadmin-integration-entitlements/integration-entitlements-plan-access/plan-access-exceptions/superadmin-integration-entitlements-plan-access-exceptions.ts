// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-integration-entitlements-plan-access.
// FLOW: services/repositories -> superadmin-integration-entitlements-plan-access-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';

export class SuperadminIntegrationEntitlementsForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'INTEGRATION_ENTITLEMENTS.FORBIDDEN',
    message = 'Insufficient integration entitlements permissions.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminIntegrationEntitlementsValidationException extends BadRequestException {
  constructor(
    errorCode = 'INTEGRATION_ENTITLEMENTS.VALIDATION_FAILED',
    message = 'Invalid integration entitlement request.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminIntegrationEntitlementsInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'INTEGRATION_ENTITLEMENTS.INTERNAL_ERROR',
    message = 'Integration entitlements persistence operation failed.',
  ) {
    super({ errorCode, message });
  }
}
