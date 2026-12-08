// RESPONSIBILITY: Command controller for admin seats management (Rule 48).
import { Body, Controller, Delete, Headers, HttpCode, HttpStatus, Param, Patch, Post, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_SEATS_MANAGEMENT_RATE_TIER } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-constants/admin-seats-management.constants.js';
import type { AdminSeatsManagementDomain } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-domain/admin-seats-management.domain.js';
import {
  AdminSeatsCreateRequestDto,
  AdminSeatsUpdateRequestDto,
} from '@/backend-admin/admin-modules/admin-seats/seats-management/management-dto/admin-seats-management.dto.js';
import { AdminSeatsManagementService } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-services/admin-seats-management.service.js';

@ApiTags('Admin Seats - Management')
@Controller('api/v1/admin/seats')
export class AdminSeatsManagementCommandController {
  constructor(private readonly service: AdminSeatsManagementService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MANAGEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Create a physical seat in a branch' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createSeat(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminSeatsCreateRequestDto,
  ): Promise<ApiSuccess<AdminSeatsManagementDomain>> {
    return this.service.createSeat(gymId, body);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MANAGEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Update a seat' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateSeat(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminSeatsUpdateRequestDto,
  ): Promise<ApiSuccess<AdminSeatsManagementDomain>> {
    return this.service.updateSeat(gymId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SEATS_MANAGEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete a seat' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  deleteSeat(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<{ deleted: boolean }>> {
    return this.service.deleteSeat(gymId, id);
  }
}
