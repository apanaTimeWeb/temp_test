// RESPONSIBILITY: Query & command controllers for lockers matrix (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { mapAdminLockersMatrixListToRag } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-mappers/admin-lockers-matrix-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_LOCKERS_MATRIX_RATE_TIER } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-constants/admin-lockers-matrix.constants.js';
import type { AdminLockersMatrixDomain } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-domain/admin-lockers-matrix.domain.js';
import { AdminLockersCreateDto, AdminLockersUpdateDto } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-dto/admin-lockers-matrix.dto.js';
import { AdminLockersMatrixService } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-services/admin-lockers-matrix.service.js';

@ApiTags('Admin Lockers - Matrix')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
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
    @AdminTenantId() gymId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminLockersMatrixDomain[]>> {
    return this.service.listLockers(gymId, branchId);
  }
}

@ApiTags('Admin Lockers - Matrix')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
@Controller('api/v1/admin/seats_shifts_lockers/lockers')
export class AdminLockersMatrixCommandController {
  constructor(private readonly service: AdminLockersMatrixService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_LOCKERS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Create a locker in a branch' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createLocker(
    @AdminTenantId() gymId: string | undefined,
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
    @AdminTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminLockersUpdateDto,
  ): Promise<ApiSuccess<AdminLockersMatrixDomain>> {
    return this.service.updateLocker(gymId, id, body);
  }
}
