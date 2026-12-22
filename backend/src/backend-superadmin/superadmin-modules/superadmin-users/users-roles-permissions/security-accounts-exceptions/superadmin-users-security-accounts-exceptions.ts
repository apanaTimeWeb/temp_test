// RESPONSIBILITY: Typed exception classes for superadmin-users-security-accounts.
// FLOW: Service/Repository -> SuperadminUsersSecurityAccounts*Exception -> HTTP error mapping

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminUsersSecurityAccountsForbiddenException extends ForbiddenException {
  constructor(message = 'USERS.SECURITY_ACCOUNTS.FORBIDDEN') {
    super(message);
  }
}

export class SuperadminUsersSecurityAccountsNotFoundException extends NotFoundException {
  constructor(resourceId: string) {
    super(`USERS.SECURITY_ACCOUNTS.NOT_FOUND:${resourceId}`);
  }
}

export class SuperadminUsersSecurityAccountsValidationException extends BadRequestException {
  constructor(message = 'USERS.SECURITY_ACCOUNTS.VALIDATION_FAILED') {
    super(message);
  }
}

export class SuperadminUsersSecurityAccountsConflictException extends ConflictException {
  constructor(message = 'USERS.SECURITY_ACCOUNTS.CONFLICT') {
    super(message);
  }
}

export class SuperadminUsersSecurityAccountsInternalException extends InternalServerErrorException {
  constructor(message = 'USERS.SECURITY_ACCOUNTS.INTERNAL_ERROR') {
    super(message);
  }
}
