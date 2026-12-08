// RESPONSIBILITY: Query & command controllers for lockers matrix (Rule 48).
import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ADMIN_LOCKERS_MATRIX_RATE_TIER } from '../matrix-constants/admin-lockers-matrix.constants.ts';
import type { AdminLockersMatrixDomain } from '../matrix-domain/admin-lockers-matrix.domain.ts';
import { AdminLockersCreateDto, AdminLockersUpdateDto } from '../matrix-dto/admin-lockers-matrix.dto.ts';
import { AdminLockersMatrixService } from '../matrix-services/admin-lockers-matrix.service.ts';

@ApiTags('Admin Lockers - Matrix')
@Controller('api/v1/admin/seats_shifts_lockers/lockers')
export class AdminLockersMatrixQueryController {
  constructor(private readonly service: AdminLockersMatrixService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_LOCKERS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'List lockers for tenant/branch' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  listLockers(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminLockersMatrixDomain[]>> {
    return this.service.listLockers(gymId, branchId);
  }
}

@ApiTags('Admin Lockers - Matrix')
@Controller('api/v1/admin/seats_shifts_lockers/lockers')
export class AdminLockersMatrixCommandController {
  constructor(private readonly service: AdminLockersMatrixService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_LOCKERS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Create a locker in a branch' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createLocker(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminLockersCreateDto,
  ): Promise<ApiSuccess<AdminLockersMatrixDomain>> {
    return this.service.createLocker(gymId, body);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_LOCKERS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Update locker status or allotment' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateLocker(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminLockersUpdateDto,
  ): Promise<ApiSuccess<AdminLockersMatrixDomain>> {
    return this.service.updateLocker(gymId, id, body);
  }
}
