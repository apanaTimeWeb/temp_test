// RESPONSIBILITY: HTTP boundary of settings-library-configuration: serves PUT / and POST /test-connection.
// FLOW: HTTP request -> SuperadminSettingsLibraryConfigurationCommandController -> SuperadminSettingsLibraryConfigurationService -> SuperadminResponseInterceptor

import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Put,
  Req,
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminSettingsLibraryConfigurationService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-services/superadmin-settings-library-configuration.service.js';
import type {
  NotificationConnectionTestResponse,
  SuperadminLibraryConfigurationDefaults,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-types/superadmin-settings-library-configuration-types.js';

type ReqShape = { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@UseInterceptors(SuperadminResponseInterceptor, SuperadminIdempotencyInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - settings-library-configuration')
@Controller(['superadmin/settings/library-configuration', 'api/v1/superadmin/settings/library-configuration'])
export class SuperadminSettingsLibraryConfigurationCommandController {
  constructor(private readonly service: SuperadminSettingsLibraryConfigurationService) {}

  private extractActor(req: ReqShape) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'PUT settings-library-configuration (root)' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Optional idempotency key for safe retries.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Library configuration defaults updated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid library configuration defaults payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Library configuration conflict.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @HttpCode(HttpStatus.OK)
  @Put()
  updateDefaults(@Req() req: ReqShape, @Body() body: unknown): Promise<SuperadminLibraryConfigurationDefaults> {
    return this.service.updateDefaults(this.extractActor(req), body);
  }

  @ApiOperation({ summary: 'POST settings-library-configuration (test-connection)' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Optional idempotency key for safe retries.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notification channel readiness checked.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @HttpCode(HttpStatus.OK)
  @Post('test-connection')
  testConnection(@Req() req: ReqShape): Promise<NotificationConnectionTestResponse> {
    return this.service.testNotificationConnection(this.extractActor(req));
  }
}
