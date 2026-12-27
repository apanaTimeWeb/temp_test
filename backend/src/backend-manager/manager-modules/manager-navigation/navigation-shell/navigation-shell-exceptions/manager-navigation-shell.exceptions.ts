// RESPONSIBILITY: Custom domain HttpExceptions with structured errorCode for manager-navigation/navigation-shell (Rules 6, 9, 64).
// FLOW: ManagerNavigationShellService / Repositories -> typed exception -> global exception filter -> ApiFailure

import {
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';

import { MANAGER_NAVIGATION_ERROR_CODES } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-constants/manager-navigation-shell.constants.js';

/** Raised when the backing PostgreSQL DataSource is absent or uninitialized. */
export class ManagerNavigationShellDatabaseUnavailableException extends ServiceUnavailableException {
  public readonly errorCode = MANAGER_NAVIGATION_ERROR_CODES.DATABASE_UNAVAILABLE;

  constructor() {
    super(MANAGER_NAVIGATION_ERROR_CODES.DATABASE_UNAVAILABLE);
  }
}

/** Raised when verified tenant library context is missing or malformed. */
export class ManagerNavigationShellTenantContextException extends UnauthorizedException {
  public readonly errorCode = MANAGER_NAVIGATION_ERROR_CODES.TENANT_CONTEXT_MISSING;

  constructor() {
    super(MANAGER_NAVIGATION_ERROR_CODES.TENANT_CONTEXT_MISSING);
  }
}

/** Raised when verified actor user context is missing or malformed. */
export class ManagerNavigationShellActorContextException extends UnauthorizedException {
  public readonly errorCode = MANAGER_NAVIGATION_ERROR_CODES.ACTOR_CONTEXT_MISSING;

  constructor() {
    super(MANAGER_NAVIGATION_ERROR_CODES.ACTOR_CONTEXT_MISSING);
  }
}

/** Raised when a notification is absent, soft-deleted, dismissed, or outside tenant/branch scope. */
export class ManagerNavigationShellNotificationNotFoundException extends NotFoundException {
  public readonly errorCode = MANAGER_NAVIGATION_ERROR_CODES.NOTIFICATION_NOT_FOUND;

  constructor() {
    super(MANAGER_NAVIGATION_ERROR_CODES.NOTIFICATION_NOT_FOUND);
  }
}

/** Raised when the authenticated manager user is missing, inactive, or not assigned to the active library/branch. */
export class ManagerNavigationShellProfileNotFoundException extends NotFoundException {
  public readonly errorCode = MANAGER_NAVIGATION_ERROR_CODES.PROFILE_NOT_FOUND;

  constructor() {
    super(MANAGER_NAVIGATION_ERROR_CODES.PROFILE_NOT_FOUND);
  }
}

/** Raised when CoreFeatureEntitlementService is unavailable (fail-closed). */
export class ManagerNavigationShellEntitlementUnavailableException extends ServiceUnavailableException {
  public readonly errorCode = MANAGER_NAVIGATION_ERROR_CODES.ENTITLEMENT_UNAVAILABLE;

  constructor() {
    super(MANAGER_NAVIGATION_ERROR_CODES.ENTITLEMENT_UNAVAILABLE);
  }
}
