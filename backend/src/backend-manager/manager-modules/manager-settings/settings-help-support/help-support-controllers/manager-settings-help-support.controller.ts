// RESPONSIBILITY: Query & Command controllers for manager help and support (Rule 48).
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ManagerTenantId } from '../../../../manager-core/manager-decorators/manager-tenant-id.decorator.ts';
import { MANAGER_HELP_SUPPORT_RATE_TIERS } from '../help-support-constants/manager-settings-help-support.constants.ts';
import type {
  ManagerSupportAnnouncementDomain,
  ManagerSupportTicketDomain,
  ManagerSystemStatusDomain,
} from '../help-support-domain/manager-settings-help-support.domain.ts';
import {
  CreateManagerSupportTicketDto,
  ManagerHelpSupportQueryDto,
} from '../help-support-dto/manager-settings-help-support.dto.ts';
import { ManagerSettingsHelpSupportService } from '../help-support-services/manager-settings-help-support.service.ts';

@ApiTags('Manager Settings - Help & Support')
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
@Controller('api/v1/manager/settings/help-support')
export class ManagerSettingsHelpSupportCommandController {
  constructor(private readonly service: ManagerSettingsHelpSupportService) {}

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
