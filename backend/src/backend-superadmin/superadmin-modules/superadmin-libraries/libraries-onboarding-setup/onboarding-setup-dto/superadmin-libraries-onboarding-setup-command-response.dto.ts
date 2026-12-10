// RESPONSIBILITY: Command response DTO for onboarding setup mutations (Rule 28 & Rule 116).
// FLOW: SuperadminLibrariesOnboardingSetupCommandController | SuperadminLibrariesOnboardingSetupOnboardingSaveService -> SuperadminLibrariesOnboardingSetupCommandResponseDto

import { ApiProperty } from '@nestjs/swagger';

import type { OnboardingSetupDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-types/superadmin-libraries-onboarding-setup-types.js';

export class SuperadminLibrariesOnboardingSetupCommandResponseDto {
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
