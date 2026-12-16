// RESPONSIBILITY: Query & command controllers for member complaints (Rule 48).
// FLOW: HTTP request -> AdminCommunicationComplaintsQueryController -> AdminCommunicationComplaintsService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminCommunicationComplaintsListToRag } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-mappers/admin-communication-complaints-rag.mapper.js';
import { ADMIN_COMMUNICATION_COMPLAINTS_RATE_TIER } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-constants/admin-communication-complaints.constants.js';
import { AdminCommunicationComplaintsListQueryDto } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-dto/admin-communication-complaints.dto.js';
import { AdminCommunicationComplaintsService } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-services/admin-communication-complaints.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminCommunicationComplaintDomain } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-domain/admin-communication-complaints.domain.js';

@ApiTags('Admin Communication - Complaints')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/communication/complaints')
export class AdminCommunicationComplaintsQueryController {
  constructor(private readonly service: AdminCommunicationComplaintsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_COMMUNICATION_COMPLAINTS_RATE_TIER)
  @ApiOperation({ summary: 'List member complaints & escalations' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'priority', required: false })
  @ApiQuery({ name: 'escalated', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'format', required: false })
  async listComplaints(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query?: AdminCommunicationComplaintsListQueryDto,
  ): Promise<ApiSuccess<AdminCommunicationComplaintDomain[]> | unknown> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query?.branchId);
    const res = await this.service.listComplaints(
      libraryId,
      authorizedBranchId,
      query?.status,
      query?.priority,
      query?.escalated,
      query?.page,
      query?.limit,
      query?.search,
    );
    if (query?.format === 'rag') {
      return mapAdminCommunicationComplaintsListToRag(res.data);
    }
    return res;
  }
}
