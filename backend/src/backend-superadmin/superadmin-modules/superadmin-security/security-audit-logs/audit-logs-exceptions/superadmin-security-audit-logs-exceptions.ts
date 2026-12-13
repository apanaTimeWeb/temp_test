// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-security-audit-logs.
// FLOW: services/repositories -> superadmin-security-audit-logs-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';

export class SuperadminSecurityAuditLogsForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'SECURITY.AUDIT_LOGS.FORBIDDEN',
    message = 'Insufficient security audit logs permissions.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSecurityAuditLogsValidationException extends BadRequestException {
  constructor(
    errorCode = 'SECURITY.AUDIT_LOGS.VALIDATION_FAILED',
    message = 'Invalid security audit logs query parameters.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSecurityAuditLogsInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'SECURITY.AUDIT_LOGS.INTERNAL_ERROR',
    message = 'Security audit logs persistence query failed.',
  ) {
    super({ errorCode, message });
  }
}
