// RESPONSIBILITY: Response DTOs for onboarding state queries and commands (Rule 28 & Rule 116).
// FLOW: ResponseMapper -> superadmin-libraries-onboarding-setup-onboarding-state-response.dto.ts -> QueryController.

import type { OnboardingSetupDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-types/superadmin-libraries-onboarding-setup-types.js';

export class SuperadminLibrariesOnboardingSetupOnboardingStateResponseDto {
  declare success: true;
  declare message: string;
  declare data: OnboardingSetupDomainRecord;
  declare requestId: string;
  declare statusCode: number;
}
