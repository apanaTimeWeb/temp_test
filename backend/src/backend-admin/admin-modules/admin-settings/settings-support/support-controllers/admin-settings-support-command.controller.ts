// RESPONSIBILITY: Command controller for admin support tickets (Rule 48, Rule 116).
import { Body, Controller, Headers, HttpCode, HttpStatus, Post, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_SETTINGS_SUPPORT_RATE_TIER } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-constants/admin-settings-support.constants.js';
import type { AdminSettingsSupportTicketDomain } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-domain/admin-settings-support.domain.js';
import { AdminSettingsSupportCreateTicketDto } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-dto/admin-settings-support.dto.js';
import { AdminSettingsSupportService } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-services/admin-settings-support.service.js';

@ApiTags('Admin Settings - Support')
@Controller('api/v1/admin/support')
export class AdminSettingsSupportCommandController {
  constructor(private readonly service: AdminSettingsSupportService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SUPPORT_RATE_TIER)
  @ApiOperation({ summary: 'Create a support ticket for HQ escalation' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createTicket(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminSettingsSupportCreateTicketDto,
  ): Promise<ApiSuccess<AdminSettingsSupportTicketDomain>> {
    return this.service.createTicket(gymId, body);
  }
}
