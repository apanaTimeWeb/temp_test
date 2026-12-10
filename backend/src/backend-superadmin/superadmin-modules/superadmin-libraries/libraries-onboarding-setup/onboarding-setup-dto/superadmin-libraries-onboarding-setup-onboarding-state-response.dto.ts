// RESPONSIBILITY: Response DTOs for onboarding state queries and commands (Rule 28 & Rule 116).
// FLOW: SuperadminLibrariesOnboardingSetupOnboardingStateQueryService | superadmin-libraries-onboarding-setup-response.mapper.ts -> SuperadminLibrariesOnboardingSetupOnboardingStateResponseDto

import { ApiProperty } from '@nestjs/swagger';

import type { OnboardingSetupDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-types/superadmin-libraries-onboarding-setup-types.js';

export class SuperadminLibrariesOnboardingSetupOnboardingStateResponseDto {
  @ApiProperty()
  declare success: true;
  @ApiProperty()
  declare message: string;
  @ApiProperty()
  declare data: OnboardingSetupDomainRecord;
  @ApiProperty()
  declare requestId: string;
  @ApiProperty()
  declare statusCode: number;
}
