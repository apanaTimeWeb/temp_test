// RESPONSIBILITY: Superadmin module artifact for superadmin-users-directory-exceptions.ts.
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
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
