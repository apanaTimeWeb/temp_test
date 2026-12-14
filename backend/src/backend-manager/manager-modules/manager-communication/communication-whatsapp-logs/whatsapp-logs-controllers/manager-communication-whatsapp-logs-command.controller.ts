// RESPONSIBILITY: Query & Command controllers for manager WhatsApp delivery logs (Rule 48).
// FLOW: HTTP request -> ManagerCommunicationWhatsappLogsCommandController -> ManagerCommunicationWhatsappLogsService -> response envelope

import { Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_WHATSAPP_LOGS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-constants/manager-communication-whatsapp-logs.constants.js';
import { ManagerCommunicationWhatsappLogsService } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-services/manager-communication-whatsapp-logs.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerWhatsappLogDomain } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-domain/manager-communication-whatsapp-logs.domain.js';

@ApiTags('Manager Communication - WhatsApp Logs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/communication/whatsapp-logs')
export class ManagerCommunicationWhatsappLogsCommandController {
  constructor(private readonly service: ManagerCommunicationWhatsappLogsService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/resend')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_WHATSAPP_LOGS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Re-queue a failed or sent WhatsApp message' })
  resendMessage(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): Promise<ApiSuccess<ManagerWhatsappLogDomain>> {
    return this.service.resendMessage(libraryId, id);
  }
}
