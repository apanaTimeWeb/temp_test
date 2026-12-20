// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-security-audit-logs.
// FLOW: services/repositories -> superadmin-security-audit-logs-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ForbiddenException,
  HttpStatus,
  InternalServerErrorException,
} from '@nestjs/common';

export class SuperadminSecurityAuditLogsForbiddenException extends ForbiddenException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode = 'SECURITY.AUDIT_LOGS.FORBIDDEN',
    message = 'Insufficient security audit logs permissions.',
    messageKey = 'errors.forbidden',
  ) {
    super({ errorCode, message, statusCode: HttpStatus.FORBIDDEN, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
  }
}

export class SuperadminSecurityAuditLogsValidationException extends BadRequestException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode = 'SECURITY.AUDIT_LOGS.VALIDATION_FAILED',
    message = 'Invalid security audit logs query parameters.',
    messageKey = 'errors.validationFailed',
  ) {
    super({ errorCode, message, statusCode: HttpStatus.BAD_REQUEST, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
  }
}

export class SuperadminSecurityAuditLogsInternalException extends InternalServerErrorException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode = 'SECURITY.AUDIT_LOGS.QUERY_FAILED',
    message = 'Security audit logs persistence query failed.',
    messageKey = 'errors.queryFailed',
  ) {
    super({ errorCode, message, statusCode: HttpStatus.INTERNAL_SERVER_ERROR, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
  }
}
