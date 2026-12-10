// RESPONSIBILITY: HTTP boundary of settings-branding: serves GET /superadmin/settings/branding; verifies the actor via guards and delegates to SuperadminSettingsBrandingService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSettingsBrandingQueryController -> SuperadminSettingsBrandingService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Put, Query, Req, UseGuards } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import { SuperadminSettingsBrandingService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-services/superadmin-settings-branding.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - settings-branding')
@Controller(['superadmin/settings/branding', 'api/v1/superadmin/settings/branding'])
export class SuperadminSettingsBrandingQueryController {
  constructor(private readonly service: SuperadminSettingsBrandingService) {}

  @ApiOperation({ summary: 'GET settings-branding (root)' })
  @Get()
  getBranding(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string) {
    if (format === 'rag') {
      return Promise.resolve(this.service.getBranding(this.extractActor(req))).then((res) => ({ format: 'rag', data: res }));
    }
    return this.service.getBranding(this.extractActor(req));
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
