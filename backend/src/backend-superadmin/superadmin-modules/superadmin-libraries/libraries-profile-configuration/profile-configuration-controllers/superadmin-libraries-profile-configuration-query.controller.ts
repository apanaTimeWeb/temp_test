// RESPONSIBILITY: Nest CQRS query routes for libraries-profile-configuration (Rule 48 & Rule 117).
// FLOW: HTTP request -> SuperadminLibrariesProfileConfigurationQueryController -> SuperadminLibrariesProfileConfigurationLibraryProfileQueryService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, HttpStatus, Query, Req, UseGuards, UseFilters, UsePipes } from '@nestjs/common';

import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminLibrariesProfileConfigurationLibraryProfileQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-services/superadmin-libraries-profile-configuration-library-profile-query.service.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/contracts/core-contracts.stub.js';

@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - libraries-profile-configuration')
@Controller('api/v1/superadmin/libraries/profile')
@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
export class SuperadminLibrariesProfileConfigurationQueryController {
  constructor(private readonly queryService: SuperadminLibrariesProfileConfigurationLibraryProfileQueryService) {}

  @ApiOperation({ summary: 'GET libraries-profile-configuration (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Library profile retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Profile not found.' })
  @Get()
  async getProfile(
    @Req() req: { user?: StandalonePlatformActorContext },
    @Query('format') format?: string,
  ): Promise<unknown> {
    const ctx = req.user as StandalonePlatformActorContext;
    if (format === 'rag') {
      return { success: true, message: 'OK', data: await this.queryService.getProfileRag(ctx), requestId: ctx?.requestId ?? null, statusCode: HttpStatus.OK };
    }
    return this.queryService.getProfileJson(ctx);
  }
}
