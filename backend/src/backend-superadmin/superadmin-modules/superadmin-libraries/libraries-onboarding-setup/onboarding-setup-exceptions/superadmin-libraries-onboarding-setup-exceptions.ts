// RESPONSIBILITY: Typed domain exceptions for libraries-onboarding-setup (Rule 6 & Rule 64).
// FLOW: SuperadminLibrariesOnboardingSetupAuthorizationService | SuperadminLibrariesOnboardingSetupOnboardingSaveService | SuperadminLibrariesOnboardingSetupOnboardingStateQueryService -> SuperadminLibrariesOnboardingSetupException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-constants/superadmin-libraries-onboarding-setup-constants.js';

export class SuperadminLibrariesOnboardingSetupException extends HttpException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(errorCode: string, message: string, status: HttpStatus, messageKey?: string) {
    const resolvedKey = messageKey ?? `errors.${errorCode.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
    super({ errorCode, messageKey: resolvedKey, message, statusCode: status }, status);
    this.errorCode = errorCode;
    this.messageKey = resolvedKey;
  }
}

export class OnboardingDraftNotFoundException extends SuperadminLibrariesOnboardingSetupException {
  constructor(draftId: string) {
    super(
      SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_CONSTANTS.ERROR_CODES.NOT_FOUND,
      `Onboarding draft ${draftId} was not found.`,
      HttpStatus.NOT_FOUND,
      'errors.onboarding_draft_not_found',
    );
  }
}
