// RESPONSIBILITY: Command controller for admin support tickets (Rule 48, Rule 116).
import { Body, Controller, Headers, HttpCode, HttpStatus, Post, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ADMIN_SETTINGS_SUPPORT_RATE_TIER } from '../support-constants/admin-settings-support.constants.ts';
import type { AdminSettingsSupportTicketDomain } from '../support-domain/admin-settings-support.domain.ts';
import { AdminSettingsSupportCreateTicketDto } from '../support-dto/admin-settings-support.dto.ts';
import { AdminSettingsSupportService } from '../support-services/admin-settings-support.service.ts';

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
