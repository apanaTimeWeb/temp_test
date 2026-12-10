// RESPONSIBILITY: Query & command controllers for seat matrix (Rule 48).
// FLOW: HTTP request -> AdminSeatsMatrixQueryController -> AdminSeatsMatrixService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminSeatsMatrixListToRag } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-mappers/admin-seats-matrix-rag.mapper.js';
import { ADMIN_SEATS_MATRIX_RATE_TIER } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-constants/admin-seats-matrix.constants.js';
import { AdminSeatsMatrixStatusUpdateDto } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-dto/admin-seats-matrix.dto.js';
import { AdminSeatsMatrixService } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-services/admin-seats-matrix.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminSeatsMatrixCellDomain } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-domain/admin-seats-matrix.domain.js';

@ApiTags('Admin Seats - Matrix')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/seats_shifts_lockers/seat-matrix')
export class AdminSeatsMatrixQueryController {
  constructor(private readonly service: AdminSeatsMatrixService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Get real-time seat occupancy matrix' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'format', required: false })
  async getMatrix(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query('branchId') branchId?: string,
    @Query('format') format?: string,
  ): Promise<ApiSuccess<AdminSeatsMatrixCellDomain[]> | unknown> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, branchId);
    const res = await this.service.getMatrix(libraryId, authorizedBranchId);
    if (format === 'rag') {
      return mapAdminSeatsMatrixListToRag(res.data);
    }
    return res;
  }
}
