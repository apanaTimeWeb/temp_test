// RESPONSIBILITY: Typed exception classes for superadmin-users-roles-permissions.
// FLOW: Service/Repository -> SuperadminUsersRolesPermissions*Exception -> HTTP error mapping

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminUsersRolesPermissionsForbiddenException extends ForbiddenException {
  constructor(message = 'USERS.ROLES.FORBIDDEN') {
    super(message);
  }
}

export class SuperadminUsersRolesPermissionsNotFoundException extends NotFoundException {
  constructor(roleKey: string) {
    super(`USERS.ROLES.NOT_FOUND:${roleKey}`);
  }
}

export class SuperadminUsersRolesPermissionsValidationException extends BadRequestException {
  constructor(message = 'USERS.ROLES.VALIDATION_FAILED') {
    super(message);
  }
}

export class SuperadminUsersRolesPermissionsConflictException extends ConflictException {
  constructor(message = 'USERS.ROLES.CONFLICT') {
    super(message);
  }
}

export class SuperadminUsersRolesPermissionsInternalException extends InternalServerErrorException {
  constructor(message = 'USERS.ROLES.INTERNAL_ERROR') {
    super(message);
  }
}
