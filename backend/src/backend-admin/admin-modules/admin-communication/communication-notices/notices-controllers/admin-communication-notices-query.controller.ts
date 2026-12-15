// RESPONSIBILITY: Query & command controllers for communication notices (Rule 48).
// FLOW: HTTP request -> AdminCommunicationNoticesQueryController -> AdminCommunicationNoticesService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminCommunicationNoticesListToRag } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-mappers/admin-communication-notices-rag.mapper.js';
import { ADMIN_COMMUNICATION_NOTICES_RATE_TIER } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-constants/admin-communication-notices.constants.js';
import { AdminCommunicationNoticesListQueryDto } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-dto/admin-communication-notices.dto.js';
import { AdminCommunicationNoticesService } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-services/admin-communication-notices.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminCommunicationNoticeDomain } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-domain/admin-communication-notices.domain.js';

@ApiTags('Admin Communication - Notices')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/communication/notices')
export class AdminCommunicationNoticesQueryController {
  constructor(private readonly service: AdminCommunicationNoticesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_COMMUNICATION_NOTICES_RATE_TIER)
  @ApiOperation({ summary: 'List library notices & announcements' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'priority', required: false })
  @ApiQuery({ name: 'activeOnly', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'format', required: false })
  async listNotices(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query?: AdminCommunicationNoticesListQueryDto,
  ): Promise<ApiSuccess<AdminCommunicationNoticeDomain[]> | unknown> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query?.branchId);
    const res = await this.service.listNotices(
      libraryId,
      authorizedBranchId,
      query?.priority,
      query?.activeOnly,
      query?.page,
      query?.limit,
      query?.search,
    );
    if (query?.format === 'rag') {
      return mapAdminCommunicationNoticesListToRag(res.data);
    }
    return res;
  }
}
