// RESPONSIBILITY: Query & command controllers for lockers matrix (Rule 48).
// FLOW: HTTP request -> AdminLockersMatrixQueryController -> AdminLockersMatrixService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminLockersMatrixListToRag } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-mappers/admin-lockers-matrix-rag.mapper.js';
import { ADMIN_LOCKERS_MATRIX_RATE_TIER } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-constants/admin-lockers-matrix.constants.js';
import {
  AdminLockersMatrixListQueryDto,
  AdminLockersPolicyQueryDto,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-dto/admin-lockers-matrix.dto.js';
import { AdminLockersMatrixService } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-services/admin-lockers-matrix.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminLockerPolicyDomain,
  AdminLockersMatrixDomain,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-domain/admin-lockers-matrix.domain.js';

@ApiTags('Admin Lockers - Matrix')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/seats_shifts_lockers/lockers')
export class AdminLockersMatrixQueryController {
  constructor(private readonly service: AdminLockersMatrixService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_LOCKERS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'List lockers for tenant/branch' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'format', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'search', required: false })
  async listLockers(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query: AdminLockersMatrixListQueryDto = new AdminLockersMatrixListQueryDto(),
  ): Promise<ApiSuccess<AdminLockersMatrixDomain[]> | unknown> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query.branchId);
    const res = await this.service.listLockers(
      libraryId,
      authorizedBranchId,
      query.status,
      query.page,
      query.limit,
      query.search,
    );
    if (query.format === 'rag') {
      return mapAdminLockersMatrixListToRag(res.data);
    }
    return res;
  }

  @Get('policy')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_LOCKERS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Get locker pricing and key deposit policy for tenant/branch' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  async getPolicy(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query: AdminLockersPolicyQueryDto = new AdminLockersPolicyQueryDto(),
  ): Promise<ApiSuccess<AdminLockerPolicyDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query.branchId);
    return this.service.getPolicy(libraryId, authorizedBranchId);
  }
}
