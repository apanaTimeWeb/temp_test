// RESPONSIBILITY: Typed exception classes and error codes for users-directory.
// FLOW: SuperadminUsersDirectoryAuthorizationService | SuperadminUsersDirectoryBulkWhatsappDispatchService | SuperadminUsersDirectoryUserCreateService -> SuperadminUsersDirectoryForbiddenException -> HTTP error mapping

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminUsersDirectoryForbiddenException extends ForbiddenException {
  constructor(message = 'USERS.DIRECTORY.FORBIDDEN') {
    super(message);
  }
}

export class SuperadminUsersDirectoryNotFoundException extends NotFoundException {
  constructor(userId: string) {
    super(`USERS.DIRECTORY.NOT_FOUND:${userId}`);
  }
}

export class SuperadminUsersDirectoryValidationException extends BadRequestException {
  constructor(message = 'USERS.DIRECTORY.VALIDATION_FAILED') {
    super(message);
  }
}

export class SuperadminUsersDirectoryConflictException extends ConflictException {
  constructor(message = 'USERS.DIRECTORY.CONFLICT') {
    super(message);
  }
}

export class SuperadminUsersDirectoryInternalException extends InternalServerErrorException {
  constructor(message = 'USERS.DIRECTORY.INTERNAL_ERROR') {
    super(message);
  }
}
