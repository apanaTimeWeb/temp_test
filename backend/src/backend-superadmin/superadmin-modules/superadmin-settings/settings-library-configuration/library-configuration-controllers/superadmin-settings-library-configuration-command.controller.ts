// RESPONSIBILITY: HTTP boundary of settings-library-configuration: serves PUT /superadmin/settings/library-configuration and POST /test-connection; verifies the actor via guards and delegates to SuperadminSettingsLibraryConfigurationService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSettingsLibraryConfigurationCommandController -> SuperadminSettingsLibraryConfigurationService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, HttpCode, HttpStatus, Post, Put, Req, UseFilters, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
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
@UseInterceptors(SuperadminIdempotencyInterceptor)
export class SuperadminSettingsLibraryConfigurationCommandController {
  constructor(private readonly service: SuperadminSettingsLibraryConfigurationService) {}

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'PUT settings-library-configuration (root)' })
  @ApiResponse({ status: 200, description: 'Library configuration defaults updated.' })
  @ApiResponse({ status: 400, description: 'Invalid library configuration defaults payload.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 500, description: 'Internal persistence error.' })
  @Put()
  updateDefaults(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Body() body: unknown,
  ) {
    return this.service.updateDefaults(this.extractActor(req), body);
  }

  @ApiOperation({ summary: 'POST settings-library-configuration (test-connection)' })
  @ApiResponse({ status: 200, description: 'Notification channel readiness checked.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 500, description: 'Internal persistence error.' })
  @HttpCode(HttpStatus.OK)
  @Post('test-connection')
  testConnection(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
  ) {
    return this.service.testNotificationConnection(this.extractActor(req));
  }
}
