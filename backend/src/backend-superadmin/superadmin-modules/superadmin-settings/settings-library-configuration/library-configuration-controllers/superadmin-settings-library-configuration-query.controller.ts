// RESPONSIBILITY: HTTP boundary of settings-library-configuration: serves GET /superadmin/settings/library-configuration; verifies the actor via guards and delegates to SuperadminSettingsLibraryConfigurationService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSettingsLibraryConfigurationQueryController -> SuperadminSettingsLibraryConfigurationService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Put, Query, Req, UseGuards } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import { SuperadminSettingsLibraryConfigurationService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-services/superadmin-settings-library-configuration.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - settings-library-configuration')
@Controller(['superadmin/settings/library-configuration', 'api/v1/superadmin/settings/library-configuration'])
export class SuperadminSettingsLibraryConfigurationQueryController {
  constructor(private readonly service: SuperadminSettingsLibraryConfigurationService) {}

  @ApiOperation({ summary: 'GET settings-library-configuration (root)' })
  @Get()
  getDefaults(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string) {
    if (format === 'rag') {
      return Promise.resolve(this.service.getDefaults(this.extractActor(req))).then((res) => ({ format: 'rag', data: res }));
    }
    return this.service.getDefaults(this.extractActor(req));
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
