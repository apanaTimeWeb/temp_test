// RESPONSIBILITY: Query controller for admin support tickets (Rule 48, Rule 116).
// FLOW: HTTP -> Controller -> Service
import { Controller, Get, HttpCode, HttpStatus, Param, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { mapAdminSettingsSupportListToRag } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-mappers/admin-settings-support-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { ApiHeader, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_SETTINGS_SUPPORT_RATE_TIER } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-constants/admin-settings-support.constants.js';
import type { AdminSettingsSupportTicketDomain } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-domain/admin-settings-support.domain.js';
import { AdminSettingsSupportService } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-services/admin-settings-support.service.js';

@ApiTags('Admin Settings - Support')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
@Controller('api/v1/admin/support')
export class AdminSettingsSupportQueryController {
  constructor(private readonly service: AdminSettingsSupportService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SUPPORT_RATE_TIER)
  @ApiOperation({ summary: 'List support tickets for tenant' })
  @ApiHeader({ name: 'x-library-id', required: true })
  listTickets(@AdminTenantId() gymId?: string): Promise<ApiSuccess<AdminSettingsSupportTicketDomain[]>> {
    return this.service.listTickets(gymId);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SUPPORT_RATE_TIER)
  @ApiOperation({ summary: 'Get support ticket detail by ID' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  getTicket(
    @AdminTenantId() gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<AdminSettingsSupportTicketDomain>> {
    return this.service.getTicket(gymId, id);
  }
}
