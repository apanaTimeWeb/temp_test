// RESPONSIBILITY: Command controller for admin seats management (Rule 48).
// FLOW: HTTP request -> AdminSeatsManagementCommandController -> AdminSeatsManagementService -> response envelope

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, Patch, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { ADMIN_SEATS_MANAGEMENT_RATE_TIER } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-constants/admin-seats-management.constants.js';
import {
  AdminSeatsCreateRequestDto,
  AdminSeatsUpdateRequestDto,
} from '@/backend-admin/admin-modules/admin-seats/seats-management/management-dto/admin-seats-management.dto.js';
import { AdminSeatsManagementService } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-services/admin-seats-management.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminSeatsManagementDomain } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-domain/admin-seats-management.domain.js';

@ApiTags('Admin Seats - Management')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/seats')
export class AdminSeatsManagementCommandController {
  constructor(private readonly service: AdminSeatsManagementService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MANAGEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Create a physical seat in a branch' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createSeat(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Body() body: AdminSeatsCreateRequestDto,
  ): Promise<ApiSuccess<AdminSeatsManagementDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const scopedBody = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createSeat(libraryId, scopedBody);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Unique idempotency key for safe retries' })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MANAGEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Update a seat' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateSeat(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id') id: string,
    @Body() body: AdminSeatsUpdateRequestDto,
  ): Promise<ApiSuccess<AdminSeatsManagementDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext);
    return this.service.updateSeat(libraryId, id, body, authorizedBranchId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Unique idempotency key for safe retries' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MANAGEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete a seat' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  deleteSeat(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<{ deleted: boolean }>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext);
    return this.service.deleteSeat(libraryId, id, authorizedBranchId);
  }
}
