// RESPONSIBILITY: Query & command controllers for seat matrix (Rule 48).
import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, Patch, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ADMIN_SEATS_MATRIX_RATE_TIER } from '../matrix-constants/admin-seats-matrix.constants.ts';
import type { AdminSeatsMatrixCellDomain } from '../matrix-domain/admin-seats-matrix.domain.ts';
import { AdminSeatsMatrixStatusUpdateDto } from '../matrix-dto/admin-seats-matrix.dto.ts';
import { AdminSeatsMatrixService } from '../matrix-services/admin-seats-matrix.service.ts';

@ApiTags('Admin Seats - Matrix')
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
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminSeatsMatrixCellDomain[]>> {
    return this.service.getMatrix(gymId, branchId);
  }
}

@ApiTags('Admin Seats - Matrix')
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
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminSeatsMatrixStatusUpdateDto,
  ): Promise<ApiSuccess<{ id: string; status: string }>> {
    return this.service.updateStatus(gymId, id, body);
  }
}
