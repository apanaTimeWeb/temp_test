// RESPONSIBILITY: Nest CQRS command routes for superadmin-navigation/navigation-shell.
// FLOW: HTTP request -> SuperadminNavigationShellCommandController -> SuperadminNavigationShellService -> PostgreSQL

import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { UpdateNavigationShellPreferencesDto } from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-dto/superadmin-navigation-shell.dto.js';
import { SuperadminNavigationShellService } from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-services/superadmin-navigation-shell.service.js';

type NavShellRequest = {
  user?: Record<string, unknown>;
  headers?: Record<string, string | string[] | undefined>;
  ip?: string;
};

@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - navigation-shell')
@Controller('api/v1/superadmin/navigation/shell')
@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
@UseFilters(CoreApiExceptionFilter)
export class SuperadminNavigationShellCommandController {
  constructor(private readonly service: SuperadminNavigationShellService) {}

  @ApiOperation({ summary: 'PATCH navigation shell density preferences' })
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiBody({ type: UpdateNavigationShellPreferencesDto })
  @ApiResponse({ status: HttpStatus.OK, description: 'Preferences updated.' })
  @Patch('preferences')
  async updatePreferences(
    @Req() req: NavShellRequest,
    @Headers('idempotency-key') idempotencyKey: string,
    @Body() body: unknown,
  ) {
    return this.service.updatePreferences(resolveVerifiedSuperadminActor(req), idempotencyKey, body);
  }

  @ApiOperation({ summary: 'PATCH mark navigation alert read' })
  @ApiParam({ name: 'id', description: 'Alert UUID.' })
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiResponse({ status: HttpStatus.OK, description: 'Alert marked as read.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Alert not found.' })
  @Patch('alerts/:id/read')
  async markAlertRead(
    @Req() req: NavShellRequest,
    @Param('id') alertId: string,
    @Headers('idempotency-key') idempotencyKey: string,
  ) {
    return this.service.markAlertRead(resolveVerifiedSuperadminActor(req), alertId, idempotencyKey);
  }

  @ApiOperation({ summary: 'POST mark all navigation alerts read' })
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiResponse({ status: HttpStatus.OK, description: 'All alerts marked as read.' })
  @HttpCode(HttpStatus.OK)
  @Post('alerts/read-all')
  async markAllAlertsRead(
    @Req() req: NavShellRequest,
    @Headers('idempotency-key') idempotencyKey: string,
  ) {
    return this.service.markAllAlertsRead(resolveVerifiedSuperadminActor(req), idempotencyKey);
  }

  @ApiOperation({ summary: 'POST superadmin navigation sign-out' })
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiResponse({ status: HttpStatus.OK, description: 'Session signed out and audited.' })
  @HttpCode(HttpStatus.OK)
  @Post('sign-out')
  async signOut(
    @Req() req: NavShellRequest,
    @Headers('idempotency-key') idempotencyKey: string,
  ) {
    return this.service.signOut(resolveVerifiedSuperadminActor(req), idempotencyKey);
  }
}
