// RESPONSIBILITY: Query & Command controllers for manager seats matrix (Rule 48).
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ManagerTenantId } from '../../../../manager-core/manager-decorators/manager-tenant-id.decorator.ts';
import { MANAGER_SEATS_MATRIX_RATE_TIERS } from '../matrix-constants/manager-seats-matrix.constants.ts';
import type {
  ManagerSeatMatrixItemDomain,
  ManagerSeatsAllocationRowDomain,
} from '../matrix-domain/manager-seats-matrix.domain.ts';
import {
  AllocateManagerSeatDto,
  ManagerSeatsMatrixQueryDto,
} from '../matrix-dto/manager-seats-matrix.dto.ts';
import { ManagerSeatsMatrixService } from '../matrix-services/manager-seats-matrix.service.ts';

@ApiTags('Manager Seats - Matrix')
@Controller('api/v1/manager/seats/matrix')
export class ManagerSeatsMatrixQueryController {
  constructor(private readonly service: ManagerSeatsMatrixService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_MATRIX_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get visual seat matrix with occupant and expiry status' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getSeatMatrix(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerSeatsMatrixQueryDto,
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain[]>> {
    return this.service.getSeatMatrix(gymId, query);
  }

  @Get('allocations')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_MATRIX_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List active member seat/shift/locker allocations' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listAllocations(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerSeatsMatrixQueryDto,
  ): Promise<ApiSuccess<ManagerSeatsAllocationRowDomain[]>> {
    return this.service.listAllocations(gymId, query.branchId);
  }
}

@ApiTags('Manager Seats - Matrix')
@Controller('api/v1/manager/seats/matrix')
export class ManagerSeatsMatrixCommandController {
  constructor(private readonly service: ManagerSeatsMatrixService) {}

  @Post('allocate')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_MATRIX_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Allocate or transfer a seat for a member and log allocation history' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  allocateSeat(
    @ManagerTenantId() gymId: string | undefined,
    @Body() dto: AllocateManagerSeatDto,
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    return this.service.allocateSeat(gymId, dto);
  }

  @Patch(':seatId/release')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_MATRIX_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Release a seat and close active seat allocation history' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  releaseSeat(
    @ManagerTenantId() gymId: string | undefined,
    @Param('seatId') seatId: string,
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    return this.service.releaseSeat(gymId, seatId);
  }
}
