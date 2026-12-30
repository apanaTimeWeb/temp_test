// RESPONSIBILITY: Command controller for seat matrix creation, status, allocation, vacate, and shift updates (Rule 48).
// FLOW: HTTP request -> AdminSeatsMatrixCommandController -> AdminSeatsMatrixService -> response envelope

import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { ADMIN_SEATS_MATRIX_RATE_TIER } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-constants/admin-seats-matrix.constants.js';
import { AdminSeatsMatrixBulkCreateDto, AdminSeatsMatrixBulkDeleteDto } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-dto/admin-seats-matrix-bulk.dto.js';
import {
  AdminSeatsMatrixAllocateSeatDto,
  AdminSeatsMatrixCreateSeatDto,
  AdminSeatsMatrixStatusUpdateDto,
  AdminSeatsMatrixUpdateShiftDto,
} from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-dto/admin-seats-matrix.dto.js';
import { AdminSeatsMatrixService } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-services/admin-seats-matrix.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminSeatsMatrixBulkDeleteResultDomain } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-domain/admin-seats-matrix.domain.js';

@ApiTags('Admin Seats - Matrix')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:seats-matrix')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/seats_shifts_lockers/seat-matrix')
export class AdminSeatsMatrixCommandController {
  constructor(private readonly service: AdminSeatsMatrixService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Seat created' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid seat payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Branch not found' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate seat code' })
  @Post('seats')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Create seat from seat matrix workflow' })
  createSeat(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Body() body: AdminSeatsMatrixCreateSeatDto,
  ): Promise<ApiSuccess<unknown>> {
    return this.service.createSeat(libraryId, body, resolveAuthorizedBranchId(tenantContext, body?.branchId), { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @Post('seats/bulk-create')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Atomically bulk-create seats (From X to Y) in a single transaction respecting plan limits' })
  bulkCreateSeats(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Body() body: AdminSeatsMatrixBulkCreateDto,
  ): Promise<ApiSuccess<unknown>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const scopedBody = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.bulkCreateSeats(libraryId, scopedBody, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Unoccupied FREE seats bulk soft-deleted' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid range or payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Branch not found' })
  @Post('seats/bulk-delete')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Bulk soft-delete unoccupied FREE seats (From X to Y) in a branch' })
  bulkDeleteSeats(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Body() body: AdminSeatsMatrixBulkDeleteDto,
  ): Promise<ApiSuccess<AdminSeatsMatrixBulkDeleteResultDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const scopedBody = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.bulkDeleteSeats(libraryId, scopedBody, { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Seat status updated' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Seat not found' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Seat has active member' })
  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Update seat operational status from matrix' })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateStatus(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminSeatsMatrixStatusUpdateDto,
  ): Promise<ApiSuccess<{ id: string; status: string }>> {
    return this.service.updateStatus(libraryId, id, body, resolveAuthorizedBranchId(tenantContext), { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Seat allocated' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid allocation payload or date' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Seat not found' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Seat or locker unavailable' })
  @Post(':id/allocate')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Allocate seat to student in PostgreSQL' })
  @ApiParam({ name: 'id', format: 'uuid' })
  allocateSeat(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminSeatsMatrixAllocateSeatDto,
  ): Promise<ApiSuccess<{ id: string; status: string; memberId: string }>> {
    return this.service.allocateSeat(libraryId, id, body, resolveAuthorizedBranchId(tenantContext), { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Seat vacated' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Seat not found' })
  @Post(':id/vacate')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Vacate allocated seat and mark FREE in PostgreSQL' })
  @ApiParam({ name: 'id', format: 'uuid' })
  vacateSeat(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiSuccess<{ id: string; status: string }>> {
    return this.service.vacateSeat(libraryId, id, resolveAuthorizedBranchId(tenantContext), { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Seat shift updated' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Seat or shift not found' })
  @Patch(':id/shift')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Update assigned shift for seat and active occupant' })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateSeatShift(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminSeatsMatrixUpdateShiftDto,
  ): Promise<ApiSuccess<{ id: string; shiftId: string | null; shiftName: string }>> {
    return this.service.updateSeatShift(libraryId, id, body, resolveAuthorizedBranchId(tenantContext), { actorId: tenantContext?.actorId, actorRole: tenantContext?.roles?.[0] });
  }
}
