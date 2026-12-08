// RESPONSIBILITY: Query & command controllers for WhatsApp delivery logs (Rule 48).
import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_WA_LOGS_RATE_TIER } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-constants/admin-communication-whatsapp-logs.constants.js';
import type { AdminCommunicationWhatsappLogDomain } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-domain/admin-communication-whatsapp-logs.domain.js';
import {
  AdminCommunicationWhatsappLogCreateDto,
  AdminCommunicationWhatsappLogStatusDto,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-dto/admin-communication-whatsapp-logs.dto.js';
import { AdminCommunicationWhatsappLogsService } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-services/admin-communication-whatsapp-logs.service.js';

@ApiTags('Admin Communication - WhatsApp Logs')
@Controller('api/v1/admin/communication/whatsapp/logs')
export class AdminCommunicationWhatsappLogsQueryController {
  constructor(private readonly service: AdminCommunicationWhatsappLogsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_WA_LOGS_RATE_TIER)
  @ApiOperation({ summary: 'List outbound WhatsApp delivery audit logs' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'messageType', required: false })
  listLogs(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
    @Query('status') status?: string,
    @Query('messageType') messageType?: string,
  ): Promise<ApiSuccess<AdminCommunicationWhatsappLogDomain[]>> {
    return this.service.listLogs(gymId, branchId, status, messageType);
  }
}

@ApiTags('Admin Communication - WhatsApp Logs')
@Controller('api/v1/admin/communication/whatsapp/logs')
export class AdminCommunicationWhatsappLogsCommandController {
  constructor(private readonly service: AdminCommunicationWhatsappLogsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_WA_LOGS_RATE_TIER)
  @ApiOperation({ summary: 'Record/queue a WhatsApp dispatch log' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createLog(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminCommunicationWhatsappLogCreateDto,
  ): Promise<ApiSuccess<AdminCommunicationWhatsappLogDomain>> {
    return this.service.createLog(gymId, body);
  }

  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_WA_LOGS_RATE_TIER)
  @ApiOperation({ summary: 'Update delivery status of a WhatsApp log' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateStatus(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminCommunicationWhatsappLogStatusDto,
  ): Promise<ApiSuccess<AdminCommunicationWhatsappLogDomain>> {
    return this.service.updateStatus(gymId, id, body);
  }
}
