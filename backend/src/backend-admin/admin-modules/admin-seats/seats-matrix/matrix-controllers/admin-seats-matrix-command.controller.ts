// RESPONSIBILITY: Query & command controllers for seat matrix (Rule 48).
// FLOW: HTTP request -> AdminSeatsMatrixCommandController -> AdminSeatsMatrixService -> response envelope

import { Body, Controller, HttpCode, HttpStatus, Param, Patch, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';

import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { ADMIN_SEATS_MATRIX_RATE_TIER } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-constants/admin-seats-matrix.constants.js';
import {
  AdminSeatsMatrixAllocateSeatDto,
  AdminSeatsMatrixCreateSeatDto,
  AdminSeatsMatrixStatusUpdateDto,
  AdminSeatsMatrixUpdateShiftDto,
} from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-dto/admin-seats-matrix.dto.js';
import { AdminSeatsMatrixService } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-services/admin-seats-matrix.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';

@ApiTags('Admin Seats - Matrix')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/seats_shifts_lockers/seat-matrix')
export class AdminSeatsMatrixCommandController {
  constructor(private readonly service: AdminSeatsMatrixService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('seats')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Create seat from seat matrix workflow' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createSeat(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Body() body: AdminSeatsMatrixCreateSeatDto,
  ): Promise<ApiSuccess<unknown>> {
    return this.service.createSeat(libraryId, body, resolveAuthorizedBranchId(tenantContext, body?.branchId));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Update seat operational status from matrix' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateStatus(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id') id: string,
    @Body() body: AdminSeatsMatrixStatusUpdateDto,
  ): Promise<ApiSuccess<{ id: string; status: string }>> {
    return this.service.updateStatus(libraryId, id, body, resolveAuthorizedBranchId(tenantContext));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/allocate')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Allocate seat to student in PostgreSQL' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  allocateSeat(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id') id: string,
    @Body() body: AdminSeatsMatrixAllocateSeatDto,
  ): Promise<ApiSuccess<{ id: string; status: string; memberId: string }>> {
    return this.service.allocateSeat(libraryId, id, body, resolveAuthorizedBranchId(tenantContext));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/vacate')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Vacate allocated seat and mark FREE in PostgreSQL' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  vacateSeat(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<{ id: string; status: string }>> {
    return this.service.vacateSeat(libraryId, id, resolveAuthorizedBranchId(tenantContext));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':id/shift')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Update assigned shift for seat and active occupant' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateSeatShift(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id') id: string,
    @Body() body: AdminSeatsMatrixUpdateShiftDto,
  ): Promise<ApiSuccess<{ id: string; shiftId: string | null; shiftName: string }>> {
    return this.service.updateSeatShift(libraryId, id, body, resolveAuthorizedBranchId(tenantContext));
  }
}
