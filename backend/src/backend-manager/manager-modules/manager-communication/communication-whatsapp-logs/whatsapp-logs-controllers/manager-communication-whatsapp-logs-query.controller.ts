// RESPONSIBILITY: Query & Command controllers for manager WhatsApp delivery logs (Rule 48).
// FLOW: HTTP request -> ManagerCommunicationWhatsappLogsQueryController -> ManagerCommunicationWhatsappLogsService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Param, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerCommunicationWhatsappLogsListToRag } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-mappers/manager-communication-whatsapp-logs-rag.mapper.js';
import { MANAGER_WHATSAPP_LOGS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-constants/manager-communication-whatsapp-logs.constants.js';
import { ManagerWhatsappLogsQueryDto } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-dto/manager-communication-whatsapp-logs.dto.js';
import { ManagerCommunicationWhatsappLogsService } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-services/manager-communication-whatsapp-logs.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerWhatsappLogDomain } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-domain/manager-communication-whatsapp-logs.domain.js';

@ApiTags('Manager Communication - WhatsApp Logs')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/communication/whatsapp-logs')
export class ManagerCommunicationWhatsappLogsQueryController {
  constructor(private readonly service: ManagerCommunicationWhatsappLogsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_WHATSAPP_LOGS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List WhatsApp delivery logs for branch' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listLogs(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerWhatsappLogsQueryDto,
  ): Promise<ApiSuccess<ManagerWhatsappLogDomain[]>> {
    return this.service.listLogs(libraryId, query);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_WHATSAPP_LOGS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export WhatsApp delivery logs as CSV' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerWhatsappLogsQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query);
  }
}
