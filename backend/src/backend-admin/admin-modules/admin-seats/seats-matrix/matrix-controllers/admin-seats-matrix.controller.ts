// RESPONSIBILITY: Query & command controllers for seat matrix (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { mapAdminSeatsMatrixListToRag } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-mappers/admin-seats-matrix-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_SEATS_MATRIX_RATE_TIER } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-constants/admin-seats-matrix.constants.js';
import type { AdminSeatsMatrixCellDomain } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-domain/admin-seats-matrix.domain.js';
import { AdminSeatsMatrixStatusUpdateDto } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-dto/admin-seats-matrix.dto.js';
import { AdminSeatsMatrixService } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-services/admin-seats-matrix.service.js';

@ApiTags('Admin Seats - Matrix')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
@Controller('api/v1/admin/seats_shifts_lockers/seat-matrix')
export class AdminSeatsMatrixQueryController {
  constructor(private readonly service: AdminSeatsMatrixService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Get real-time seat occupancy matrix' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  getMatrix(
    @AdminTenantId() gymId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminSeatsMatrixCellDomain[]>> {
    return this.service.getMatrix(gymId, branchId);
  }
}

@ApiTags('Admin Seats - Matrix')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
@Controller('api/v1/admin/seats_shifts_lockers/seat-matrix')
export class AdminSeatsMatrixCommandController {
  constructor(private readonly service: AdminSeatsMatrixService) {}

  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MATRIX_RATE_TIER)
  @ApiOperation({ summary: 'Update seat operational status from matrix' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateStatus(
    @AdminTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminSeatsMatrixStatusUpdateDto,
  ): Promise<ApiSuccess<{ id: string; status: string }>> {
    return this.service.updateStatus(gymId, id, body);
  }
}
