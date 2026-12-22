// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-security-ip-firewall.
// FLOW: services/repositories -> superadmin-security-ip-firewall-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminSecurityIpFirewallForbiddenException extends ForbiddenException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode = 'SECURITY.IP_FIREWALL.FORBIDDEN',
    message = 'Insufficient IP firewall management permissions.',
    messageKey = 'errors.forbidden',
  ) {
    super({ errorCode, message, statusCode: HttpStatus.FORBIDDEN, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
  }
}

export class SuperadminSecurityIpFirewallValidationException extends BadRequestException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode = 'SECURITY.IP_FIREWALL.VALIDATION_FAILED',
    message = 'Invalid IP firewall rule payload.',
    messageKey = 'errors.validationFailed',
  ) {
    super({ errorCode, message, statusCode: HttpStatus.BAD_REQUEST, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
  }
}

export class SuperadminSecurityIpFirewallNotFoundException extends NotFoundException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode = 'SECURITY.IP_FIREWALL.RULE_NOT_FOUND',
    message = 'IP firewall rule was not found.',
    messageKey = 'errors.notFound',
  ) {
    super({ errorCode, message, statusCode: HttpStatus.NOT_FOUND, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
  }
}

export class SuperadminSecurityIpFirewallConflictException extends ConflictException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode = 'SECURITY.IP_FIREWALL.CONFLICT',
    message = 'IP firewall rule already exists.',
    messageKey = 'errors.conflict',
  ) {
    super({ errorCode, message, statusCode: HttpStatus.CONFLICT, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
  }
}

export class SuperadminSecurityIpFirewallInternalException extends InternalServerErrorException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode = 'SECURITY.IP_FIREWALL.QUERY_FAILED',
    message = 'IP firewall persistence query failed.',
    messageKey = 'errors.queryFailed',
  ) {
    super({ errorCode, message, statusCode: HttpStatus.INTERNAL_SERVER_ERROR, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
  }
}
