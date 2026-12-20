// RESPONSIBILITY: Domain-typed HTTP exceptions with structured errorCode/messageKey payloads for data-export-management.
// FLOW: services/repositories -> superadmin-export-management-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

function errorBody(errorCode: string, messageKey: string, message: string) {
  return { errorCode, messageKey, message };
}

export class SuperadminExportManagementForbiddenException extends ForbiddenException {
  constructor(errorCode = 'EXPORT.MANAGEMENT.FORBIDDEN', message = 'Insufficient export management permissions.') {
    super(errorBody(errorCode, 'errors.forbidden', message));
  }
}

export class SuperadminExportManagementValidationException extends BadRequestException {
  constructor(errorCode = 'EXPORT.MANAGEMENT.VALIDATION_FAILED', message = 'Invalid export management request.') {
    super(errorBody(errorCode, 'errors.validationFailed', message));
  }
}

export class SuperadminExportManagementNotFoundException extends NotFoundException {
  constructor(errorCode = 'EXPORT.MANAGEMENT.NOT_FOUND', message = 'Export job was not found.') {
    super(errorBody(errorCode, 'errors.notFound', message));
  }
}

export class SuperadminExportManagementConflictException extends ConflictException {
  constructor(errorCode = 'EXPORT.MANAGEMENT.CONFLICT', message = 'Export job state conflict.') {
    super(errorBody(errorCode, 'errors.conflict', message));
  }
}

export class SuperadminExportManagementInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'EXPORT.MANAGEMENT.INTERNAL_ERROR',
    message = 'Export management persistence operation failed.',
  ) {
    super(errorBody(errorCode, 'errors.internalError', message));
  }
}
