// RESPONSIBILITY: HTTP boundary of settings-library-configuration: serves GET /superadmin/settings/library-configuration; verifies the actor via guards and delegates to SuperadminSettingsLibraryConfigurationService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSettingsLibraryConfigurationQueryController -> SuperadminSettingsLibraryConfigurationService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Query, Req, UseFilters, UseGuards, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminSettingsLibraryConfigurationService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-services/superadmin-settings-library-configuration.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - settings-library-configuration')
@Controller(['superadmin/settings/library-configuration', 'api/v1/superadmin/settings/library-configuration'])
export class SuperadminSettingsLibraryConfigurationQueryController {
  constructor(private readonly service: SuperadminSettingsLibraryConfigurationService) {}

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'GET settings-library-configuration (root)' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: 200, description: 'Library configuration defaults retrieved.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 404, description: 'Library configuration defaults not configured.' })
  @ApiResponse({ status: 500, description: 'Internal persistence error.' })
  @Get()
  async getDefaults(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Query('format') format?: string,
  ) {
    const res = await this.service.getDefaults(this.extractActor(req));
    if (format === 'rag') {
      return { format: 'rag', data: res };
    }
    return res;
  }
}
