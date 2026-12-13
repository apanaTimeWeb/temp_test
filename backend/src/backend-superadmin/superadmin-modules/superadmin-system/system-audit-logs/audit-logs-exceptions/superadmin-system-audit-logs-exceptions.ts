// RESPONSIBILITY: Typed HTTP exceptions for superadmin-system-audit-logs.
// FLOW: Repository/Service -> SystemAuditLogs*Exception -> NestJS global exception filter

import { HttpException, HttpStatus } from '@nestjs/common';

export type SystemAuditLogsErrorCode =
  | 'SYSTEM_AUDIT_LOGS_BAD_REQUEST'
  | 'SYSTEM_AUDIT_LOGS_FORBIDDEN'
  | 'SYSTEM_AUDIT_LOGS_DATASOURCE_UNAVAILABLE'
  | 'SYSTEM_AUDIT_LOGS_QUERY_FAILED';

export class SystemAuditLogsException extends HttpException {
  readonly code: SystemAuditLogsErrorCode;

  constructor(code: SystemAuditLogsErrorCode, message: string, status: HttpStatus) {
    super({ code, message }, status);
    this.code = code;
  }
}

export class SystemAuditLogsBadRequestException extends SystemAuditLogsException {
  constructor(message: string, code: SystemAuditLogsErrorCode = 'SYSTEM_AUDIT_LOGS_BAD_REQUEST') {
    super(code, message, HttpStatus.BAD_REQUEST);
  }
}

export class SystemAuditLogsForbiddenException extends SystemAuditLogsException {
  constructor(message = 'Forbidden: missing superadmin.system.audit_logs.view permission') {
    super('SYSTEM_AUDIT_LOGS_FORBIDDEN', message, HttpStatus.FORBIDDEN);
  }
}

export class SystemAuditLogsInternalException extends SystemAuditLogsException {
  constructor(
    code: Extract<SystemAuditLogsErrorCode, 'SYSTEM_AUDIT_LOGS_DATASOURCE_UNAVAILABLE' | 'SYSTEM_AUDIT_LOGS_QUERY_FAILED'>,
    message: string,
  ) {
    super(code, message, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
