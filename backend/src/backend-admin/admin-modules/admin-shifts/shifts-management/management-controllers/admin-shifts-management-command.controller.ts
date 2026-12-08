// RESPONSIBILITY: Command controller for admin shifts management (Rule 48).
import { Body, Controller, Delete, Headers, HttpCode, HttpStatus, Param, Patch, Post, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_SHIFTS_MANAGEMENT_RATE_TIER } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-constants/admin-shifts-management.constants.js';
import type { AdminShiftsManagementDomain } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-domain/admin-shifts-management.domain.js';
import {
  AdminShiftsCreateRequestDto,
  AdminShiftsUpdateRequestDto,
} from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-dto/admin-shifts-management.dto.js';
import { AdminShiftsManagementService } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-services/admin-shifts-management.service.js';

@ApiTags('Admin Shifts - Management')
@Controller('api/v1/admin/shifts')
export class AdminShiftsManagementCommandController {
  constructor(private readonly service: AdminShiftsManagementService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_SHIFTS_MANAGEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Create a branch operating shift' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createShift(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminShiftsCreateRequestDto,
  ): Promise<ApiSuccess<AdminShiftsManagementDomain>> {
    return this.service.createShift(gymId, body);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SHIFTS_MANAGEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Update a branch shift' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateShift(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminShiftsUpdateRequestDto,
  ): Promise<ApiSuccess<AdminShiftsManagementDomain>> {
    return this.service.updateShift(gymId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SHIFTS_MANAGEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete a branch shift' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  deleteShift(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<{ deleted: boolean }>> {
    return this.service.deleteShift(gymId, id);
  }
}
