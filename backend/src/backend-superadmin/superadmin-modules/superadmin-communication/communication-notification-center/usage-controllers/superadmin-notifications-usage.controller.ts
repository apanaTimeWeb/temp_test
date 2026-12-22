// RESPONSIBILITY: HTTP boundary of notifications-usage: serves GET /superadmin/notifications/usage and /accounts; enforces guards, envelope, HttpStatus constants, and PII-free RAG.
// FLOW: HTTP request -> SuperadminNotificationsUsageController -> SuperadminNotificationsUsageService -> response envelope

import { Controller, Get, HttpStatus, Query, Req, UseGuards, UseInterceptors, UsePipes, ValidationPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';

import { SuperadminNotificationsUsageQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/usage-dto/superadmin-notifications-usage-query.dto.js';
import { SuperadminNotificationsUsageRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/usage-mappers/superadmin-notifications-usage-rag.mapper.js';
import { SuperadminNotificationsUsageService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/usage-services/superadmin-notifications-usage.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }))
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - notifications-usage')
@Controller([
  'superadmin/notifications/usage',
  'api/v1/superadmin/notifications/usage',
  'superadmin/communication/usage',
  'api/v1/superadmin/communication/usage',
])
export class SuperadminNotificationsUsageController {
  constructor(private readonly service: SuperadminNotificationsUsageService) {}

  @ApiOperation({ summary: 'GET notifications-usage (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notification channel usage summary retrieved.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal server or persistence error.' })
  @Get()
  async getUsage(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query() query: SuperadminNotificationsUsageQueryDto,
  ) {
    const actor = resolveVerifiedSuperadminActor(req);
    const summary = await this.service.getUsage(actor, { days: query.days });
    if (query.format === 'rag') {
      return SuperadminNotificationsUsageRagMapper.toRagDocument([summary as unknown as Record<string, unknown>]);
    }
    return summary;
  }
}

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - notifications-usage')
@Controller([
  'superadmin/communication/accounts',
  'api/v1/superadmin/communication/accounts',
])
export class SuperadminNotificationsAccountsController {
  constructor(private readonly service: SuperadminNotificationsUsageService) {}

  @ApiOperation({ summary: 'GET communication/accounts (target library accounts)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Target library accounts retrieved.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @Get()
  async getAccounts(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
  ) {
    const actor = resolveVerifiedSuperadminActor(req);
    return this.service.getAccounts(actor);
  }
}
