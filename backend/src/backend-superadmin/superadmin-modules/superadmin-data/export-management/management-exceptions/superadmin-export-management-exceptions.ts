// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-export-management.
// FLOW: services/repositories -> superadmin-export-management-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminExportManagementForbiddenException extends ForbiddenException {
  constructor(errorCode = 'EXPORT.MANAGEMENT.FORBIDDEN', message = 'Insufficient export management permissions.') {
    super({ errorCode, message });
  }
}

export class SuperadminExportManagementValidationException extends BadRequestException {
  constructor(errorCode = 'EXPORT.MANAGEMENT.VALIDATION_FAILED', message = 'Invalid export management request.') {
    super({ errorCode, message });
  }
}

export class SuperadminExportManagementNotFoundException extends NotFoundException {
  constructor(errorCode = 'EXPORT.MANAGEMENT.NOT_FOUND', message = 'Export job was not found.') {
    super({ errorCode, message });
  }
}

export class SuperadminExportManagementConflictException extends ConflictException {
  constructor(errorCode = 'EXPORT.MANAGEMENT.CONFLICT', message = 'Export job state conflict.') {
    super({ errorCode, message });
  }
}

export class SuperadminExportManagementInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'EXPORT.MANAGEMENT.INTERNAL_ERROR',
    message = 'Export management persistence operation failed.',
  ) {
    super({ errorCode, message });
  }
}
