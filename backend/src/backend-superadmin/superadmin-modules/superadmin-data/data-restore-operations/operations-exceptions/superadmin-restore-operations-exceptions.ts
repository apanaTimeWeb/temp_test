// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-restore-operations.
// FLOW: services/repositories -> superadmin-restore-operations-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminRestoreOperationsForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'RESTORE.OPERATIONS.FORBIDDEN',
    message = 'Insufficient restore operations permissions.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminRestoreOperationsValidationException extends BadRequestException {
  constructor(
    errorCode = 'RESTORE.OPERATIONS.VALIDATION_FAILED',
    message = 'Invalid restore operation request.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminRestoreOperationsNotFoundException extends NotFoundException {
  constructor(
    errorCode = 'RESTORE.OPERATIONS.NOT_FOUND',
    message = 'Restore snapshot or operation record was not found.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminRestoreOperationsInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'RESTORE.OPERATIONS.INTERNAL_ERROR',
    message = 'Restore operations persistence query failed.',
  ) {
    super({ errorCode, message });
  }
}
