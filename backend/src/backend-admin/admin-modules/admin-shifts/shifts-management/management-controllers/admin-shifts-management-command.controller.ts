// RESPONSIBILITY: Command controller for admin shifts management (Rule 48).
// FLOW: HTTP request -> AdminShiftsManagementCommandController -> AdminShiftsManagementService -> response envelope

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, Patch, Post, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { ADMIN_SHIFTS_MANAGEMENT_RATE_TIER } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-constants/admin-shifts-management.constants.js';
import {
  AdminShiftsCreateRequestDto,
  AdminShiftsUpdateRequestDto,
} from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-dto/admin-shifts-management.dto.js';
import { AdminShiftsManagementService } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-services/admin-shifts-management.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminShiftsManagementDomain } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-domain/admin-shifts-management.domain.js';

@ApiTags('Admin Shifts - Management')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/shifts')
export class AdminShiftsManagementCommandController {
  constructor(private readonly service: AdminShiftsManagementService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_SHIFTS_MANAGEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Create a branch operating shift' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createShift(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Body() body: AdminShiftsCreateRequestDto,
    @Req() req?: { user?: { actorId?: string; sub?: string } },
  ): Promise<ApiSuccess<AdminShiftsManagementDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const scopedBody = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    const actorId = req?.user?.actorId ?? req?.user?.sub;
    return this.service.createShift(libraryId, scopedBody, actorId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Unique idempotency key for safe retries' })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SHIFTS_MANAGEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Update a branch shift' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateShift(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id') id: string,
    @Body() body: AdminShiftsUpdateRequestDto,
    @Req() req?: { user?: { actorId?: string; sub?: string } },
  ): Promise<ApiSuccess<AdminShiftsManagementDomain>> {
    const actorId = req?.user?.actorId ?? req?.user?.sub;
    return this.service.updateShift(libraryId, id, body, tenantContext?.branchId, actorId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Unique idempotency key for safe retries' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SHIFTS_MANAGEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete a branch shift' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  deleteShift(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id') id: string,
    @Req() req?: { user?: { actorId?: string; sub?: string } },
  ): Promise<ApiSuccess<{ deleted: boolean }>> {
    const actorId = req?.user?.actorId ?? req?.user?.sub;
    return this.service.deleteShift(libraryId, id, tenantContext?.branchId, actorId);
  }
}
