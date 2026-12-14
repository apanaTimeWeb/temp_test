// RESPONSIBILITY: Nest CQRS query routes for libraries-onboarding-setup (Rule 48 & Rule 117).
// FLOW: HTTP request -> SuperadminLibrariesOnboardingSetupQueryController -> SuperadminLibrariesOnboardingSetupOnboardingStateQueryService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, HttpStatus, Param, Query, Req, UseGuards, UseFilters, UsePipes } from '@nestjs/common';

import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminLibrariesOnboardingSetupOnboardingStateQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-services/superadmin-libraries-onboarding-setup-onboarding-state-query.service.js';

import type { OnboardingActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-services/superadmin-libraries-onboarding-setup-authorization.service.js';

@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - libraries-onboarding-setup')
@Controller('api/v1/superadmin/libraries/onboarding')
@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
export class SuperadminLibrariesOnboardingSetupQueryController {
  constructor(private readonly queryService: SuperadminLibrariesOnboardingSetupOnboardingStateQueryService) {}

  @ApiOperation({ summary: 'GET libraries-onboarding-setup (:libraryId)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Library onboarding state retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid libraryId parameter.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get(':libraryId')
  async getState(
    @Req() req: { user?: OnboardingActorContext },
    @Param('libraryId') libraryId: string,
    @Query('format') format?: string,
  ): Promise<unknown> {
    const ctx = req.user as OnboardingActorContext;
    if (format === 'rag') {
      return { success: true, message: 'OK', data: await this.queryService.getStateRag(ctx, libraryId), requestId: ctx?.requestId ?? null, statusCode: HttpStatus.OK };
    }
    return this.queryService.getStateJson(ctx, libraryId);
  }
}
