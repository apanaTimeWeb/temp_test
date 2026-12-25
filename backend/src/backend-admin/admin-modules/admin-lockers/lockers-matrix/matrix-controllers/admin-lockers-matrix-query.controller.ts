// RESPONSIBILITY: Query controller for lockers matrix and pricing policy with RAG projection (Rule 48).
// FLOW: HTTP request -> AdminLockersMatrixQueryController -> AdminLockersMatrixService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { ADMIN_LOCKERS_MATRIX_RATE_TIER } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-constants/admin-lockers-matrix.constants.js';
import { AdminLockersMatrixListQueryDto, AdminLockersMemberPreviewQueryDto, AdminLockersPolicyQueryDto } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-dto/admin-lockers-matrix.dto.js';
import { mapAdminLockersMatrixListToRag } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-mappers/admin-lockers-matrix-rag.mapper.js';
import { AdminLockersMatrixService } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-services/admin-lockers-matrix.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminLockerPolicyDomain, AdminLockersMatrixDomain } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-domain/admin-lockers-matrix.domain.js';

@ApiTags('Admin Lockers - Matrix')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:lockers-matrix')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/seats_shifts_lockers/lockers')
export class AdminLockersMatrixQueryController {
  constructor(private readonly service: AdminLockersMatrixService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_LOCKERS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'List lockers for tenant/branch' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Lockers listed' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter query' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'search', required: false })
  async listLockers(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query: AdminLockersMatrixListQueryDto = new AdminLockersMatrixListQueryDto(),
  ): Promise<ApiSuccess<AdminLockersMatrixDomain[]> | unknown> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query.branchId);
    const res = await this.service.listLockers(libraryId, authorizedBranchId, query.status, query.page, query.limit, query.search);
    return query.format === 'rag' ? mapAdminLockersMatrixListToRag(res) : res;
  }

  @Get('member-preview')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_LOCKERS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Read-only active member preview (masked phone + shift) for locker allocation' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Matching member previews returned' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'q', required: true })
  async previewMembers(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query: AdminLockersMemberPreviewQueryDto = new AdminLockersMemberPreviewQueryDto(),
  ): Promise<ApiSuccess<unknown[]>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query.branchId);
    return this.service.previewMembers(libraryId, authorizedBranchId, query.q);
  }

  @Get('policy')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_LOCKERS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Get locker pricing and key deposit policy for tenant/branch' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Locker policy returned' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  async getPolicy(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query: AdminLockersPolicyQueryDto = new AdminLockersPolicyQueryDto(),
  ): Promise<ApiSuccess<AdminLockerPolicyDomain> | unknown> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query.branchId);
    const res = await this.service.getPolicy(libraryId, authorizedBranchId);
    return query.format === 'rag' ? mapAdminLockersMatrixListToRag(res) : res;
  }
}
