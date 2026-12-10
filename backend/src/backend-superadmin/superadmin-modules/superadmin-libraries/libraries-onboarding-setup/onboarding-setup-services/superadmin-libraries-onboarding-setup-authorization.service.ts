// RESPONSIBILITY: Actor authorization guard helpers for libraries-onboarding-setup (Rule 83).
// FLOW: SuperadminLibrariesOnboardingSetupCommandController | SuperadminLibrariesOnboardingSetupOnboardingSaveService | SuperadminLibrariesOnboardingSetupOnboardingStateQueryService | SuperadminLibrariesOnboardingSetupQueryController -> SuperadminLibrariesOnboardingSetupAuthorizationService -> domain rules only

import { Injectable, HttpStatus } from '@nestjs/common';

import { SuperadminLibrariesOnboardingSetupException } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-exceptions/superadmin-libraries-onboarding-setup-exceptions.js';
import { SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-constants/superadmin-libraries-onboarding-setup-constants.js';

export interface OnboardingActorContext {
  readonly actorId: string;
  readonly sessionId: string;
  readonly requestId: string;
  readonly expiresAtMs: number;
}

/**
 * superadmin-libraries-onboarding-setup-authorization.service implementation.
 */
@Injectable()
export class SuperadminLibrariesOnboardingSetupAuthorizationService {
  assertAuthorized(context: OnboardingActorContext, nowMs: number = Date.now()): void {
    if (!context || !context.actorId || !context.sessionId) {
      throw new SuperadminLibrariesOnboardingSetupException(
        SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_CONSTANTS.ERROR_CODES.UNAUTHORIZED,
        'Superadmin actor context is missing.',
        HttpStatus.UNAUTHORIZED,
      );
    }
    if (context.expiresAtMs <= nowMs) {
      throw new SuperadminLibrariesOnboardingSetupException(
        SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_CONSTANTS.ERROR_CODES.FORBIDDEN,
        'Superadmin session has expired.',
        HttpStatus.FORBIDDEN,
      );
    }
  }
}
