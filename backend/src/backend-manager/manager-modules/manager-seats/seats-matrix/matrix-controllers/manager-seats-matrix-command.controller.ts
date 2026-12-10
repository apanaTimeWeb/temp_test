// RESPONSIBILITY: Query & Command controllers for manager seats matrix (Rule 48).
// FLOW: HTTP request -> ManagerSeatsMatrixCommandController -> ManagerSeatsMatrixService -> response envelope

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
export class ManagerSeatsMatrixCommandController {
  constructor(private readonly service: ManagerSeatsMatrixService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('allocate')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_MATRIX_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Allocate or transfer a seat for a member and log allocation history' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  allocateSeat(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: AllocateManagerSeatDto,
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    return this.service.allocateSeat(libraryId, dto);
  }

  @Patch(':seatId/release')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_MATRIX_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Release a seat and close active seat allocation history' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  releaseSeat(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('seatId') seatId: string,
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    return this.service.releaseSeat(libraryId, seatId);
  }
}
