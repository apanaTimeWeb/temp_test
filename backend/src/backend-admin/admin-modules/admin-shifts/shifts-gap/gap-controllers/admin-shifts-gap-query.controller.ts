// RESPONSIBILITY: Query controller for shift capacity gap analytics (Rule 48).
import { Controller, Get, Headers, HttpCode, HttpStatus, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ADMIN_SHIFTS_GAP_RATE_TIER } from '../gap-constants/admin-shifts-gap.constants.ts';
import type { AdminShiftsGapItemDomain } from '../gap-domain/admin-shifts-gap.domain.ts';
import { AdminShiftsGapService } from '../gap-services/admin-shifts-gap.service.ts';

@ApiTags('Admin Shifts - Gap Analysis')
@Controller('api/v1/admin/shifts/gap')
export class AdminShiftsGapQueryController {
  constructor(private readonly service: AdminShiftsGapService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SHIFTS_GAP_RATE_TIER)
  @ApiOperation({ summary: 'Compute seat capacity gap per shift' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  getShiftGaps(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminShiftsGapItemDomain[]>> {
    return this.service.getShiftGaps(gymId, branchId);
  }
}
