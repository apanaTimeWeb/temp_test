// RESPONSIBILITY: Query & Command controllers for manager help and support (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { mapManagerSettingsHelpSupportListToRag } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-mappers/manager-settings-help-support-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { MANAGER_HELP_SUPPORT_RATE_TIERS } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-constants/manager-settings-help-support.constants.js';
import type {
  ManagerSupportAnnouncementDomain,
  ManagerSupportTicketDomain,
  ManagerSystemStatusDomain,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-domain/manager-settings-help-support.domain.js';
import {
  CreateManagerSupportTicketDto,
  ManagerHelpSupportQueryDto,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-dto/manager-settings-help-support.dto.js';
import { ManagerSettingsHelpSupportService } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-services/manager-settings-help-support.service.js';

@ApiTags('Manager Settings - Help & Support')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
@Controller('api/v1/manager/settings/help-support')
export class ManagerSettingsHelpSupportQueryController {
  constructor(private readonly service: ManagerSettingsHelpSupportService) {}

  @Get('tickets')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_HELP_SUPPORT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List support tickets raised by branch manager' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listTickets(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerHelpSupportQueryDto,
  ): Promise<ApiSuccess<ManagerSupportTicketDomain[]>> {
    return this.service.listTickets(gymId, query);
  }

  @Get('tickets/:id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_HELP_SUPPORT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get single support ticket detail' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getTicketById(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<ManagerSupportTicketDomain>> {
    return this.service.getTicketById(gymId, id);
  }

  @Get('announcements')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_HELP_SUPPORT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List active platform and admin announcements' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listAnnouncements(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerHelpSupportQueryDto,
  ): Promise<ApiSuccess<ManagerSupportAnnouncementDomain[]>> {
    return this.service.listAnnouncements(gymId, query.branchId);
  }

  @Get('system-status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_HELP_SUPPORT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get operational system status for manager portal' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getSystemStatus(
    @ManagerTenantId() gymId: string | undefined,
  ): Promise<ApiSuccess<ManagerSystemStatusDomain>> {
    return this.service.getSystemStatus(gymId);
  }
}

@ApiTags('Manager Settings - Help & Support')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
@Controller('api/v1/manager/settings/help-support')
export class ManagerSettingsHelpSupportCommandController {
  constructor(private readonly service: ManagerSettingsHelpSupportService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('tickets')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_HELP_SUPPORT_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Create a new support ticket' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  createTicket(
    @ManagerTenantId() gymId: string | undefined,
    @Body() dto: CreateManagerSupportTicketDto,
  ): Promise<ApiSuccess<ManagerSupportTicketDomain>> {
    return this.service.createTicket(gymId, dto);
  }
}
