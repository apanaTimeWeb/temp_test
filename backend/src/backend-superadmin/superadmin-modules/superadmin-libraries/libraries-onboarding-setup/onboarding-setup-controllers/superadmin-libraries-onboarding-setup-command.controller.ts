// RESPONSIBILITY: Nest CQRS command routes for libraries-onboarding-setup (Rule 48 & Rule 103).
// FLOW: HTTP request -> SuperadminLibrariesOnboardingSetupCommandController -> SuperadminLibrariesOnboardingSetupOnboardingSaveService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Headers, HttpStatus, Post, Req, UseGuards, UseFilters, UsePipes } from '@nestjs/common';

import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminLibrariesOnboardingSetupOnboardingSaveService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-services/superadmin-libraries-onboarding-setup-onboarding-save.service.js';

import type { OnboardingActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-services/superadmin-libraries-onboarding-setup-authorization.service.js';
import type { SuperadminLibrariesOnboardingSetupCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-dto/superadmin-libraries-onboarding-setup-command-response.dto.js';

@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - libraries-onboarding-setup')
@Controller('api/v1/superadmin/libraries/onboarding')
@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
export class SuperadminLibrariesOnboardingSetupCommandController {
  constructor(private readonly saveService: SuperadminLibrariesOnboardingSetupOnboardingSaveService) {}

  @ApiOperation({ summary: 'POST libraries-onboarding-setup (save)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Library onboarding step saved successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid onboarding payload or idempotency key.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Post('save')
  async saveStep(
    @Req() req: { user?: OnboardingActorContext },
    @Headers('idempotency-key') idempotencyKey: string,
    @Body() body: unknown,
  ): Promise<SuperadminLibrariesOnboardingSetupCommandResponseDto> {
    return this.saveService.execute(req.user as OnboardingActorContext, idempotencyKey, body);
  }
}
