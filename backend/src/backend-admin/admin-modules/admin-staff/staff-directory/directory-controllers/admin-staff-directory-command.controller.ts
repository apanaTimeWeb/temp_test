// RESPONSIBILITY: Query & command controllers for staff directory (Rule 48).
// FLOW: HTTP request -> AdminStaffDirectoryCommandController -> AdminStaffDirectoryService -> response envelope

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, Patch, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { ADMIN_STAFF_DIRECTORY_RATE_TIER } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-constants/admin-staff-directory.constants.js';
import {
  AdminStaffDirectoryCreateDto,
  AdminStaffDirectoryUpdateDto,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-dto/admin-staff-directory.dto.js';
import { AdminStaffDirectoryService } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-services/admin-staff-directory.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminStaffDirectoryDomain } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-domain/admin-staff-directory.domain.js';

@ApiTags('Admin Staff - Directory')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller(['api/v1/admin/staff_users', 'api/v1/admin/staff'])
export class AdminStaffDirectoryCommandController {
  constructor(private readonly service: AdminStaffDirectoryService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Create a staff / branch manager profile' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createStaff(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminStaffDirectoryCreateDto,
  ): Promise<ApiSuccess<AdminStaffDirectoryDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const payload = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createStaff(libraryId, payload);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Update staff profile, salary, bank details, or status' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateStaff(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminStaffDirectoryUpdateDto,
  ): Promise<ApiSuccess<AdminStaffDirectoryDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const payload = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.updateStaff(libraryId, id, payload, tenantContext?.branchId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Delete('sessions/:sessionId')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Revoke an active staff session' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'sessionId', format: 'uuid' })
  revokeSession(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('sessionId') sessionId: string,
  ): Promise<ApiSuccess<{ id: string }>> {
    return this.service.revokeSession(libraryId, sessionId, tenantContext?.branchId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Deactivate & soft-delete a staff member' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  deleteStaff(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<{ id: string }>> {
    return this.service.deleteStaff(libraryId, id, tenantContext?.branchId);
  }
}
