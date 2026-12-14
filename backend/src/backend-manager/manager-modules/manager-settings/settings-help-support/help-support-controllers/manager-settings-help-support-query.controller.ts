// RESPONSIBILITY: Query & Command controllers for manager help and support (Rule 48).
// FLOW: HTTP request -> ManagerSettingsHelpSupportQueryController -> ManagerSettingsHelpSupportService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerSettingsHelpSupportListToRag } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-mappers/manager-settings-help-support-rag.mapper.js';
import { MANAGER_HELP_SUPPORT_RATE_TIERS } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-constants/manager-settings-help-support.constants.js';
import { ManagerHelpSupportQueryDto } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-dto/manager-settings-help-support.dto.js';
import { ManagerSettingsHelpSupportService } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-services/manager-settings-help-support.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerSupportAnnouncementDomain,
  ManagerSupportTicketDomain,
  ManagerSystemStatusDomain,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-domain/manager-settings-help-support.domain.js';

@ApiTags('Manager Settings - Help & Support')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/settings/help-support')
export class ManagerSettingsHelpSupportQueryController {
  constructor(private readonly service: ManagerSettingsHelpSupportService) {}

  @Get('tickets')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_HELP_SUPPORT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List support tickets raised by branch manager' })
  async listTickets(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerHelpSupportQueryDto,
  ): Promise<ApiSuccess<ManagerSupportTicketDomain[] | unknown>> {
    const result = await this.service.listTickets(libraryId, query);
    if (query.format === 'rag') {
      return mapManagerSettingsHelpSupportListToRag(result) as ApiSuccess<unknown>;
    }
    return result;
  }

  @Get('tickets/:id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_HELP_SUPPORT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get single support ticket detail' })
  getTicketById(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): Promise<ApiSuccess<ManagerSupportTicketDomain>> {
    return this.service.getTicketById(libraryId, id);
  }

  @Get('announcements')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_HELP_SUPPORT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List active platform and admin announcements' })
  async listAnnouncements(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerHelpSupportQueryDto,
  ): Promise<ApiSuccess<ManagerSupportAnnouncementDomain[] | unknown>> {
    const result = await this.service.listAnnouncements(libraryId, query);
    if (query.format === 'rag') {
      return mapManagerSettingsHelpSupportListToRag(result) as ApiSuccess<unknown>;
    }
    return result;
  }

  @Get('system-status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_HELP_SUPPORT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get operational system status for manager portal' })
  getSystemStatus(
    @ManagerTenantId() libraryId: string | undefined,
  ): Promise<ApiSuccess<ManagerSystemStatusDomain>> {
    return this.service.getSystemStatus(libraryId);
  }
}
