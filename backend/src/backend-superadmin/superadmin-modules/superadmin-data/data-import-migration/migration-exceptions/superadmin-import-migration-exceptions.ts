// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-import-migration.
// FLOW: services/repositories -> superadmin-import-migration-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminImportMigrationForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'IMPORT.MIGRATION.FORBIDDEN',
    message = 'Insufficient import migration permissions.',
    messageKey = errorCode,
  ) {
    super({ errorCode, messageKey, message });
  }
}

export class SuperadminImportMigrationValidationException extends BadRequestException {
  constructor(
    errorCode = 'IMPORT.MIGRATION.VALIDATION_FAILED',
    message = 'Invalid import migration request.',
    messageKey = errorCode,
  ) {
    super({ errorCode, messageKey, message });
  }
}

export class SuperadminImportMigrationNotFoundException extends NotFoundException {
  constructor(
    errorCode = 'IMPORT.MIGRATION.NOT_FOUND',
    message = 'Import batch was not found.',
    messageKey = errorCode,
  ) {
    super({ errorCode, messageKey, message });
  }
}

export class SuperadminImportMigrationConflictException extends ConflictException {
  constructor(
    errorCode = 'IMPORT.MIGRATION.CONFLICT',
    message = 'Import batch state conflict.',
    messageKey = errorCode,
  ) {
    super({ errorCode, messageKey, message });
  }
}

export class SuperadminImportMigrationInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'IMPORT.MIGRATION.INTERNAL_ERROR',
    message = 'Import migration persistence operation failed.',
    messageKey = errorCode,
  ) {
    super({ errorCode, messageKey, message });
  }
}
