// RESPONSIBILITY: Command controller for manager seats matrix (Rule 48).
// FLOW: HTTP request -> ManagerSeatsMatrixCommandController -> ManagerSeatsMatrixService -> response envelope

import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_SEATS_MATRIX_RATE_TIERS } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-constants/manager-seats-matrix.constants.js';
import {
  AllocateManagerSeatDto,
  CreateManagerMatrixSeatDto,
  SwapManagerMatrixSeatsDto,
  UpdateManagerMatrixSeatDto,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-dto/manager-seats-matrix.dto.js';
import { ManagerSeatsMatrixService } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-services/manager-seats-matrix.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerSeatMatrixItemDomain } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-domain/manager-seats-matrix.domain.js';

@ApiTags('Manager Seats - Matrix')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/seats/matrix')
export class ManagerSeatsMatrixCommandController {
  constructor(private readonly service: ManagerSeatsMatrixService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_MATRIX_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Create a physical study seat in the branch matrix' })
  createSeat(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: CreateManagerMatrixSeatDto,
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    return this.service.createSeat(libraryId, dto);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('allocate')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_MATRIX_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Allocate or transfer a seat for a member and log allocation history' })
  allocateSeat(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: AllocateManagerSeatDto,
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    return this.service.allocateSeat(libraryId, dto);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('swap')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_MATRIX_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Relocate a member or mutually swap two seats atomically' })
  swapSeats(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: SwapManagerMatrixSeatsDto,
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    return this.service.swapSeats(libraryId, dto);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':seatId')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_MATRIX_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update seat zone/wing or maintenance status' })
  updateSeat(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('seatId', new ParseUUIDPipe({ version: '4' })) seatId: string,
    @Body() dto: UpdateManagerMatrixSeatDto,
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    return this.service.updateSeat(libraryId, seatId, dto);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':seatId/release')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_MATRIX_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Release a seat and close active seat allocation history' })
  releaseSeat(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('seatId', new ParseUUIDPipe({ version: '4' })) seatId: string,
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    return this.service.releaseSeat(libraryId, seatId);
  }
}
