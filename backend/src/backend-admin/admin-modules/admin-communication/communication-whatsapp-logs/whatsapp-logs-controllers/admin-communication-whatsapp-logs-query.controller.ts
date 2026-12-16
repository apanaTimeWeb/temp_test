// RESPONSIBILITY: Query & command controllers for WhatsApp delivery logs (Rule 48).
// FLOW: HTTP request -> AdminCommunicationWhatsappLogsQueryController -> AdminCommunicationWhatsappLogsService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminCommunicationWhatsappLogsListToRag } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-mappers/admin-communication-whatsapp-logs-rag.mapper.js';
import { ADMIN_WA_LOGS_RATE_TIER } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-constants/admin-communication-whatsapp-logs.constants.js';
import { AdminCommunicationWhatsappLogsListQueryDto } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-dto/admin-communication-whatsapp-logs.dto.js';
import { AdminCommunicationWhatsappLogsService } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-services/admin-communication-whatsapp-logs.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminCommunicationWhatsappLogDomain } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-domain/admin-communication-whatsapp-logs.domain.js';

@ApiTags('Admin Communication - WhatsApp Logs')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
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
  @ApiQuery({ name: 'dispatchMode', required: false })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  @ApiQuery({ name: 'format', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'search', required: false })
  async listLogs(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query: AdminCommunicationWhatsappLogsListQueryDto = new AdminCommunicationWhatsappLogsListQueryDto(),
  ): Promise<ApiSuccess<AdminCommunicationWhatsappLogDomain[]> | unknown> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query.branchId);
    const res = await this.service.listLogs(
      libraryId,
      authorizedBranchId,
      query.status,
      query.messageType,
      query.page,
      query.limit,
      query.search,
      query.dispatchMode,
      query.dateFrom,
      query.dateTo,
    );
    if (query.format === 'rag') {
      return mapAdminCommunicationWhatsappLogsListToRag(res.data);
    }
    return res;
  }
}
