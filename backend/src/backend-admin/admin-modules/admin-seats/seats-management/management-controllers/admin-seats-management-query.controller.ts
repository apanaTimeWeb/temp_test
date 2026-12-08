// RESPONSIBILITY: Query controller for admin seats management (Rule 48).
import { Controller, Get, Headers, HttpCode, HttpStatus, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ADMIN_SEATS_MANAGEMENT_RATE_TIER } from '../management-constants/admin-seats-management.constants.ts';
import type { AdminSeatsManagementDomain } from '../management-domain/admin-seats-management.domain.ts';
import { AdminSeatsManagementService } from '../management-services/admin-seats-management.service.ts';

@ApiTags('Admin Seats - Management')
@Controller('api/v1/admin/seats')
export class AdminSeatsManagementQueryController {
  constructor(private readonly service: AdminSeatsManagementService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MANAGEMENT_RATE_TIER)
  @ApiOperation({ summary: 'List physical seats for tenant/branch' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  listSeats(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminSeatsManagementDomain[]>> {
    return this.service.listSeats(gymId, branchId);
  }
}
