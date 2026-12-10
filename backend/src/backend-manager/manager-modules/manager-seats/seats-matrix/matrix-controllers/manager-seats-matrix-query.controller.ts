// RESPONSIBILITY: Query & Command controllers for manager seats matrix (Rule 48).
// FLOW: HTTP request -> ManagerSeatsMatrixQueryController -> ManagerSeatsMatrixService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerSeatsMatrixListToRag } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-mappers/manager-seats-matrix-rag.mapper.js';
import { MANAGER_SEATS_MATRIX_RATE_TIERS } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-constants/manager-seats-matrix.constants.js';
import {
  AllocateManagerSeatDto,
  ManagerSeatsMatrixQueryDto,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-dto/manager-seats-matrix.dto.js';
import { ManagerSeatsMatrixService } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-services/manager-seats-matrix.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerSeatMatrixItemDomain,
  ManagerSeatsAllocationRowDomain,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-domain/manager-seats-matrix.domain.js';

@ApiTags('Manager Seats - Matrix')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/seats/matrix')
export class ManagerSeatsMatrixQueryController {
  constructor(private readonly service: ManagerSeatsMatrixService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_MATRIX_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get visual seat matrix with occupant and expiry status' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getSeatMatrix(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerSeatsMatrixQueryDto,
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain[]>> {
    return this.service.getSeatMatrix(libraryId, query);
  }

  @Get('allocations')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_MATRIX_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List active member seat/shift/locker allocations' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listAllocations(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerSeatsMatrixQueryDto,
  ): Promise<ApiSuccess<ManagerSeatsAllocationRowDomain[]>> {
    return this.service.listAllocations(libraryId, query.branchId);
  }
}
