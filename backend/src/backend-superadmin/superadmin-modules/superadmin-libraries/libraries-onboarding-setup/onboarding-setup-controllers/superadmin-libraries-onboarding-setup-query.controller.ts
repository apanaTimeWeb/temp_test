// RESPONSIBILITY: Nest CQRS query routes for libraries-onboarding-setup (Rule 48 & Rule 117).
// FLOW: HTTP request -> SuperadminLibrariesOnboardingSetupQueryController -> SuperadminLibrariesOnboardingSetupOnboardingStateQueryService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, HttpStatus, Param, Query, Req, UseGuards, UseFilters, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-constants/superadmin-libraries-onboarding-setup-constants.js';
import { SuperadminLibrariesOnboardingSetupException } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-exceptions/superadmin-libraries-onboarding-setup-exceptions.js';
import { SuperadminLibrariesOnboardingSetupOnboardingStateQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-services/superadmin-libraries-onboarding-setup-onboarding-state-query.service.js';

import type { OnboardingActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-services/superadmin-libraries-onboarding-setup-authorization.service.js';

@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - libraries-onboarding-setup')
@Controller('api/v1/superadmin/libraries/onboarding')
@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
@UseFilters(CoreApiExceptionFilter)
export class SuperadminLibrariesOnboardingSetupQueryController {
  constructor(private readonly queryService: SuperadminLibrariesOnboardingSetupOnboardingStateQueryService) {}

  @ApiOperation({ summary: 'GET libraries-onboarding-setup (:libraryId)' })
  @ApiParam({ name: 'libraryId', description: 'UUID of the library or onboarding draft.' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'], description: 'Response format (default json).' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Library onboarding state retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid libraryId or format parameter.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get(':libraryId')
  async getState(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('libraryId') libraryId: string,
    @Query('format') format?: string,
  ): Promise<unknown> {
    if (format !== undefined && format !== 'json' && format !== 'rag') {
      throw new SuperadminLibrariesOnboardingSetupException(
        SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_CONSTANTS.ERROR_CODES.INVALID_FORMAT,
        'Query parameter format must be either json or rag.',
        HttpStatus.BAD_REQUEST,
        'errors.onboarding_query_format_invalid',
      );
    }
    const actor = resolveVerifiedSuperadminActor(req);
    const expiresAtMs =
      typeof req.user?.expiresAtMs === 'number' && Number.isFinite(req.user.expiresAtMs)
        ? req.user.expiresAtMs
        : typeof req.user?.exp === 'number' && Number.isFinite(req.user.exp)
          ? req.user.exp * 1000
          : 0;
    const ctx: OnboardingActorContext = {
      actorId: actor.actorId,
      sessionId: actor.sessionId,
      requestId: actor.requestId,
      expiresAtMs,
    };
    if (format === 'rag') {
      return { success: true, message: 'OK', data: await this.queryService.getStateRag(ctx, libraryId), requestId: ctx.requestId, statusCode: HttpStatus.OK };
    }
    return this.queryService.getStateJson(ctx, libraryId);
  }
}
