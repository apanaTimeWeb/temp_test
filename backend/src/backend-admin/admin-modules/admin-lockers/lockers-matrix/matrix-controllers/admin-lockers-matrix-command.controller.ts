// RESPONSIBILITY: Command controller for locker creation, bulk generation, allotment, and policy (Rule 48).
// FLOW: HTTP request -> AdminLockersMatrixCommandController -> AdminLockersMatrixService -> response envelope

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Put, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { ADMIN_LOCKERS_MATRIX_RATE_TIER } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-constants/admin-lockers-matrix.constants.js';
import { AdminLockersBulkCreateDto } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-dto/admin-lockers-matrix-bulk.dto.js';
import { AdminLockersCreateDto, AdminLockersUpdateDto, AdminLockersUpsertPolicyDto } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-dto/admin-lockers-matrix.dto.js';
import { AdminLockersMatrixService } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-services/admin-lockers-matrix.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminLockerPolicyDomain, AdminLockersBulkDeleteResultDomain, AdminLockersBulkResultDomain, AdminLockersMatrixDomain } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-domain/admin-lockers-matrix.domain.js';

@ApiTags('Admin Lockers - Matrix')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:lockers-matrix')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/seats_shifts_lockers/lockers')
export class AdminLockersMatrixCommandController {
  constructor(private readonly service: AdminLockersMatrixService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Locker created' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate locker code' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_LOCKERS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Create a locker in a branch' })
  createLocker(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Body() body: AdminLockersCreateDto,
  ): Promise<ApiSuccess<AdminLockersMatrixDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const scopedBody = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createLocker(libraryId, scopedBody, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Lockers bulk created' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid range or payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'All requested codes already exist' })
  @Post('bulk')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_LOCKERS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Bulk generate consecutive lockers (From X to Y) in a branch' })
  bulkCreateLockers(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Body() body: AdminLockersBulkCreateDto,
  ): Promise<ApiSuccess<AdminLockersBulkResultDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const scopedBody = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.bulkCreateLockers(libraryId, scopedBody, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Unoccupied lockers bulk soft-deleted' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid range or payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @Post('bulk-delete')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_LOCKERS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Bulk soft-delete unoccupied FREE lockers (From X to Y) in a branch' })
  bulkDeleteLockers(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Body() body: AdminLockersBulkCreateDto,
  ): Promise<ApiSuccess<AdminLockersBulkDeleteResultDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const scopedBody = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.bulkDeleteLockers(libraryId, scopedBody, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Locker updated' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid payload or date range' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Locker or member not found' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Locker occupied or member already assigned' })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_LOCKERS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Update locker status or allotment' })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateLocker(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminLockersUpdateDto,
  ): Promise<ApiSuccess<AdminLockersMatrixDomain>> {
    return this.service.updateLocker(libraryId, id, body, tenantContext?.branchId, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_LOCKERS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete an unoccupied locker' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Locker deleted' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Locker not found' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Locker is currently occupied' })
  deleteLocker(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiSuccess<{ id: string }>> {
    return this.service.deleteLocker(libraryId, id, tenantContext?.branchId, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Locker policy saved' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid policy payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @Put('policy')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_LOCKERS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Upsert locker pricing and caution deposit policy' })
  upsertPolicy(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Body() body: AdminLockersUpsertPolicyDto,
  ): Promise<ApiSuccess<AdminLockerPolicyDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    return this.service.upsertPolicy(libraryId, body, authorizedBranchId, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }
}
