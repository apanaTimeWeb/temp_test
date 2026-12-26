// RESPONSIBILITY: Thin query controller for communication notices with tenant-tz activeOnly and RAG projection.
// FLOW: HTTP request -> AdminCommunicationNoticesQueryController -> service -> ApiSuccess / RAG

import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import {
  AdminTenantId,
  AdminTenantScope,
  resolveAuthorizedBranchId,
  type AdminTenantContext,
} from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';

import { ADMIN_COMMUNICATION_NOTICES_RATE_TIER } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-constants/admin-communication-notices.constants.js';
import { AdminCommunicationNoticesListQueryDto } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-dto/admin-communication-notices.dto.js';
import {
  mapAdminCommunicationNoticesListToRag,
  mapAdminCommunicationNoticesToRag,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-mappers/admin-communication-notices-rag.mapper.js';
import { AdminCommunicationNoticesService } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-services/admin-communication-notices.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminCommunicationNoticeDomain } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-domain/admin-communication-notices.domain.js';

@ApiTags('Admin Communication - Notices')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:communication-notices')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/communication/notices')
export class AdminCommunicationNoticesQueryController {
  constructor(private readonly service: AdminCommunicationNoticesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_COMMUNICATION_NOTICES_RATE_TIER)
  @ApiOperation({ summary: 'List library notices & announcements' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'priority', required: false })
  @ApiQuery({ name: 'activeOnly', required: false, enum: ['true', 'false'] })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated notices returned' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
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
      return mapAdminCommunicationNoticesListToRag(res);
    }
    return res;
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_COMMUNICATION_NOTICES_RATE_TIER)
  @ApiOperation({ summary: 'Get a single library notice by ID' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notice returned' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid UUID' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Notice not found' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  async getNoticeById(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Query('format') format?: 'json' | 'rag',
  ): Promise<ApiSuccess<AdminCommunicationNoticeDomain> | unknown> {
    const res = await this.service.getNoticeById(libraryId, id, tenantContext?.branchId);
    if (format === 'rag') {
      return { ...res, format: 'rag', data: mapAdminCommunicationNoticesToRag(res.data, 0) };
    }
    return res;
  }
}
