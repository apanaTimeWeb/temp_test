// RESPONSIBILITY: Query controller for admin support tickets (Rule 48, Rule 116).
import { Controller, Get, Headers, HttpCode, HttpStatus, Param, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_SETTINGS_SUPPORT_RATE_TIER } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-constants/admin-settings-support.constants.js';
import type { AdminSettingsSupportTicketDomain } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-domain/admin-settings-support.domain.js';
import { AdminSettingsSupportService } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-services/admin-settings-support.service.js';

@ApiTags('Admin Settings - Support')
@Controller('api/v1/admin/support')
export class AdminSettingsSupportQueryController {
  constructor(private readonly service: AdminSettingsSupportService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SUPPORT_RATE_TIER)
  @ApiOperation({ summary: 'List support tickets for tenant' })
  @ApiHeader({ name: 'x-library-id', required: true })
  listTickets(@Headers('x-library-id') gymId?: string): Promise<ApiSuccess<AdminSettingsSupportTicketDomain[]>> {
    return this.service.listTickets(gymId);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SUPPORT_RATE_TIER)
  @ApiOperation({ summary: 'Get support ticket detail by ID' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  getTicket(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<AdminSettingsSupportTicketDomain>> {
    return this.service.getTicket(gymId, id);
  }
}
