// RESPONSIBILITY: Typed exceptions with errorCode and messageKey for superadmin-navigation/navigation-shell.
import { HttpException, HttpStatus } from '@nestjs/common';

import { SUPERADMIN_NAVIGATION_SHELL_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-constants/superadmin-navigation-shell-constants.js';

export class SuperadminNavigationShellException extends HttpException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(errorCode: string, message: string, status: HttpStatus, messageKey?: string) {
    const resolvedKey = messageKey ?? `errors.${errorCode.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
    super({ errorCode, messageKey: resolvedKey, message, statusCode: status }, status);
    this.errorCode = errorCode;
    this.messageKey = resolvedKey;
  }
}

export class NavigationShellAlertNotFoundException extends SuperadminNavigationShellException {
  constructor() {
    super(
      SUPERADMIN_NAVIGATION_SHELL_CONSTANTS.ERROR_CODES.ALERT_NOT_FOUND,
      'Navigation shell alert was not found.',
      HttpStatus.NOT_FOUND,
      'errors.navigation_shell_alert_not_found',
    );
  }
}
