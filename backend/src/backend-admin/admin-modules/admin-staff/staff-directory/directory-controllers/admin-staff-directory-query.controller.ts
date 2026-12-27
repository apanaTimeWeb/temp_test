// RESPONSIBILITY: Query controller for staff directory, sessions, login history, and audit activity (Rule 48, 116).
// FLOW: HTTP request -> AdminStaffDirectoryQueryController -> AdminStaffDirectoryService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Query, Res, SetMetadata, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminStaffDirectoryListToRag } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-mappers/admin-staff-directory-rag.mapper.js';
import { ADMIN_STAFF_DIRECTORY_RATE_TIER } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-constants/admin-staff-directory.constants.js';
import {
  AdminStaffDirectoryAuditQueryDto,
  AdminStaffDirectoryListQueryDto,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-dto/admin-staff-directory-extra.dto.js';
import { AdminStaffDirectoryService } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-services/admin-staff-directory.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminStaffActivityDomain,
  AdminStaffDirectoryDomain,
  AdminStaffLoginHistoryDomain,
  AdminStaffSessionDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-domain/admin-staff-directory.domain.js';

@ApiTags('Admin Staff - Directory')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:staff-directory')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller(['api/v1/admin/staff_users', 'api/v1/admin/staff'])
export class AdminStaffDirectoryQueryController {
  constructor(private readonly service: AdminStaffDirectoryService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'List branch staff & managers' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'roleLabel', required: false })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Staff directory listed successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter or pagination parameters' })
  async listStaff(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query() query?: AdminStaffDirectoryListQueryDto,
  ): Promise<ApiSuccess<AdminStaffDirectoryDomain[]> | unknown> {
    const res = await this.service.listStaff(
      libraryId,
      resolveAuthorizedBranchId(tenantContext, query?.branchId),
      query?.status,
      query?.roleLabel,
      query,
    );
    return query?.format === 'rag' ? mapAdminStaffDirectoryListToRag(res) : res;
  }

  @Get('sessions')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'List active sessions for branch staff & managers' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active staff sessions listed successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter or pagination parameters' })
  listSessions(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query() query?: AdminStaffDirectoryAuditQueryDto,
  ): Promise<ApiSuccess<AdminStaffSessionDomain[]>> {
    return this.service.listSessions(libraryId, resolveAuthorizedBranchId(tenantContext, query?.branchId), query);
  }

  @Get('history')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'List login history for branch staff & managers' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Staff login history listed successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter or pagination parameters' })
  listLoginHistory(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query() query?: AdminStaffDirectoryAuditQueryDto,
  ): Promise<ApiSuccess<AdminStaffLoginHistoryDomain[]>> {
    return this.service.listLoginHistory(libraryId, resolveAuthorizedBranchId(tenantContext, query?.branchId), query);
  }

  @Get('activity')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'List audit activity for branch staff & managers' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Staff audit activity listed successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter or pagination parameters' })
  listActivity(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query() query?: AdminStaffDirectoryAuditQueryDto,
  ): Promise<ApiSuccess<AdminStaffActivityDomain[]>> {
    return this.service.listActivity(libraryId, resolveAuthorizedBranchId(tenantContext, query?.branchId), query);
  }

  @Get(':id/photo')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Stream private staff profile photo bytes' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Staff profile photo binary bytes' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Photo not found' })
  async getStaffPhoto(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ): Promise<void> {
    const file = await this.service.getStaffPhoto(libraryId, id, tenantContext?.branchId);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Length', String(file.buffer.length));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.end(file.buffer);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Get single staff member details' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Staff profile retrieved successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Staff profile not found' })
  getStaffById(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiSuccess<AdminStaffDirectoryDomain>> {
    return this.service.getStaffById(libraryId, id, tenantContext?.branchId);
  }
}
