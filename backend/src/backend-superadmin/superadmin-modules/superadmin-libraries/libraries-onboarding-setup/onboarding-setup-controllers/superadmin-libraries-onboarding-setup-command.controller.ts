// RESPONSIBILITY: Nest CQRS command routes for libraries-onboarding-setup (Rule 48 & Rule 103).
// FLOW: HTTP POST/PUT -> superadmin-libraries-onboarding-setup-command.controller.ts -> OnboardingSaveService.

import { Body, Controller, Headers, Post, Req, UseGuards, UseFilters } from '@nestjs/common';
import { CorePlatformJwtGuard } from '../../../../../core/identity/guards/core-platform-jwt.guard.ts';
import { CoreApiExceptionFilter } from '../../../../../core/http/filters/core-api-exception.filter.ts';
import { SuperadminLibrariesOnboardingSetupOnboardingSaveService } from '../onboarding-setup-services/superadmin-libraries-onboarding-setup-onboarding-save.service.ts';
import type { OnboardingActorContext } from '../onboarding-setup-services/superadmin-libraries-onboarding-setup-authorization.service.ts';
import type { SuperadminLibrariesOnboardingSetupCommandResponseDto } from '../onboarding-setup-dto/superadmin-libraries-onboarding-setup-command-response.dto.ts';

@Controller('api/v1/superadmin/libraries/onboarding')
@UseGuards(CorePlatformJwtGuard)
@UseFilters(CoreApiExceptionFilter)
export class SuperadminLibrariesOnboardingSetupCommandController {
  constructor(private readonly saveService: SuperadminLibrariesOnboardingSetupOnboardingSaveService) {}

  @Post('save')
  async saveStep(
    @Req() req: { user?: OnboardingActorContext },
    @Headers('idempotency-key') idempotencyKey: string,
    @Body() body: unknown,
  ): Promise<SuperadminLibrariesOnboardingSetupCommandResponseDto> {
    return this.saveService.execute(req.user as OnboardingActorContext, idempotencyKey, body);
  }
}
